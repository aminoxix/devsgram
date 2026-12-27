package expo.modules.videoclip

import android.content.Context
import android.media.MediaMetadataRetriever
import android.net.Uri
import androidx.annotation.OptIn
import androidx.media3.common.Effect
import androidx.media3.common.MediaItem
import androidx.media3.common.MimeTypes
import androidx.media3.common.util.UnstableApi
import androidx.media3.effect.Presentation
import androidx.media3.transformer.Composition
import androidx.media3.transformer.DefaultEncoderFactory
import androidx.media3.transformer.EditedMediaItem
import androidx.media3.transformer.EditedMediaItemSequence
import androidx.media3.transformer.Effects
import androidx.media3.transformer.ExportException
import androidx.media3.transformer.ExportResult
import androidx.media3.transformer.InAppMp4Muxer
import androidx.media3.transformer.Transformer
import androidx.media3.transformer.VideoEncoderSettings
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import java.io.File
import java.util.UUID
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException

// Sharp at 720p, and under 10 MB for 30 seconds.
private const val VIDEO_BITRATE = 2_500_000
private const val SHORT_SIDE = 720

private class VideoClipException(message: String, cause: Throwable? = null) : CodedException(message, cause)

private class Source(val durationMs: Long, val shortSide: Int)

@OptIn(UnstableApi::class)
class VideoClipModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("VideoClip")

    AsyncFunction("prepare") Coroutine { uri: Uri, startS: Double, lengthS: Double ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      val source = withContext(Dispatchers.IO) { read(context, uri) }
      val startMs = (startS * 1000).toLong().coerceIn(0, source.durationMs)
      val endMs = (startMs + (lengthS * 1000).toLong()).coerceAtMost(source.durationMs)
      if (endMs <= startMs) throw VideoClipException("The file has no video in it")

      val output = File(context.cacheDir, "clip-${UUID.randomUUID()}.mp4")
      // Transformer has to be used from a thread with a looper.
      withContext(Dispatchers.Main) { convert(context, uri, startMs, endMs, source.shortSide, output) }
      Uri.fromFile(output).toString()
    }
  }

  private fun read(context: Context, uri: Uri): Source {
    val retriever = MediaMetadataRetriever()
    try {
      retriever.setDataSource(context, uri)
      fun number(key: Int) = retriever.extractMetadata(key)?.toLongOrNull() ?: 0
      return Source(
        number(MediaMetadataRetriever.METADATA_KEY_DURATION),
        minOf(
          number(MediaMetadataRetriever.METADATA_KEY_VIDEO_WIDTH),
          number(MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT),
        ).toInt(),
      )
    } catch (e: RuntimeException) {
      throw VideoClipException("The video couldn't be read", e)
    } finally {
      retriever.release()
    }
  }

  private suspend fun convert(context: Context, uri: Uri, startMs: Long, endMs: Long, shortSide: Int, output: File) =
    suspendCancellableCoroutine { continuation ->
      val clip = MediaItem.Builder()
        .setUri(uri)
        .setClippingConfiguration(
          MediaItem.ClippingConfiguration.Builder().setStartPositionMs(startMs).setEndPositionMs(endMs).build(),
        )
        .build()
      // Only ever made smaller.
      val resize = if (shortSide > SHORT_SIDE) listOf<Effect>(Presentation.createForShortSide(SHORT_SIDE)) else emptyList()
      val item = EditedMediaItem.Builder(clip).setEffects(Effects(emptyList(), resize)).build()
      val composition = Composition.Builder(EditedMediaItemSequence.Builder(item).build())
        // Phones record HDR that others show washed out.
        .setHdrMode(Composition.HDR_MODE_TONE_MAP_HDR_TO_SDR_USING_OPEN_GL)
        .build()

      val transformer = Transformer.Builder(context)
        .setVideoMimeType(MimeTypes.VIDEO_H264)
        .setAudioMimeType(MimeTypes.AUDIO_AAC)
        .setEncoderFactory(
          DefaultEncoderFactory.Builder(context)
            .setRequestedVideoEncoderSettings(VideoEncoderSettings.Builder().setBitrate(VIDEO_BITRATE).build())
            .build(),
        )
        // Puts the file's index first, so playback can start before it's all there.
        .setMuxerFactory(InAppMp4Muxer.Factory())
        .addListener(object : Transformer.Listener {
          override fun onCompleted(composition: Composition, result: ExportResult) = continuation.resume(Unit)

          override fun onError(composition: Composition, result: ExportResult, exception: ExportException) {
            output.delete()
            continuation.resumeWithException(VideoClipException("The video couldn't be converted", exception))
          }
        })
        .build()
      transformer.start(composition, output.path)
      continuation.invokeOnCancellation {
        appContext.mainQueue.launch { transformer.cancel() }
      }
    }
}
