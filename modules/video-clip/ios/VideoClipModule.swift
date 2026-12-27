import AVFoundation
import ExpoModulesCore

public class VideoClipModule: Module {
  // About 2.6 Mbps with sound: sharp at 720p, and under 10 MB for 30 seconds.
  private static let bytesPerSecond = 325_000.0

  public func definition() -> ModuleDefinition {
    Name("VideoClip")

    AsyncFunction("prepare") { (source: URL, startS: Double, lengthS: Double) async throws -> String in
      let asset = AVURLAsset(url: source)
      let duration = try await asset.load(.duration).seconds
      let start = max(0, min(startS, duration))
      let length = min(lengthS, duration - start)

      guard try await !asset.loadTracks(withMediaType: .video).isEmpty, length > 0 else {
        throw VideoClipException("The file has no video in it")
      }
      // Upright video comes out as 720x1280.
      guard let export = AVAssetExportSession(asset: asset, presetName: AVAssetExportPreset1280x720) else {
        throw VideoClipException("This video can't be converted")
      }
      let output = FileManager.default.temporaryDirectory.appendingPathComponent("clip-\(UUID().uuidString).mp4")
      export.outputURL = output
      export.outputFileType = .mp4
      export.timeRange = CMTimeRange(
        start: CMTime(seconds: start, preferredTimescale: 600),
        duration: CMTime(seconds: length, preferredTimescale: 600)
      )
      export.fileLengthLimit = Int64(length * Self.bytesPerSecond)
      // Puts the file's index first, so playback can start before it's all there.
      export.shouldOptimizeForNetworkUse = true

      await export.export()
      guard export.status == .completed else {
        throw VideoClipException(export.error?.localizedDescription ?? "The video couldn't be converted")
      }
      return output.absoluteString
    }
  }
}

internal final class VideoClipException: GenericException<String>, @unchecked Sendable {
  override var reason: String { param }
}
