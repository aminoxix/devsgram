export type LegalSection = {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
};

export type LegalDocumentContent = {
  title: string;
  effectiveDate: string;
  intro: string;
  sections: LegalSection[];
};

// Public, so privacy requests don't have to go through a channel that
// exposes them. Swap for a dedicated support address before store review.
export const LEGAL_CONTACT_URL = "https://github.com/aminoxix/devsgram/issues";

const EFFECTIVE_DATE = "December 27, 2026";

// Shared by the Privacy Policy and the account deletion page, so the two
// can't describe deletion differently.
const WHAT_DELETION_REMOVES =
  "Deleting your account is immediate and permanent. It removes your account, profile, commits, loops, stories, comments, likes, follows, messages, blocks, reports you made, portfolio, challenge history and uploaded media from devsgram. One-to-one conversations you were in are removed for both people. A community you own is handed to its longest-standing moderator or member, or deleted if nobody else is in it.";

const contactSection: LegalSection = {
  heading: "Contact",
  paragraphs: [
    `Questions or requests about this document can be sent through ${LEGAL_CONTACT_URL}. Don't include personal or account details in a public issue; ask for a private contact channel and we'll follow up.`,
  ],
};

export const PRIVACY_POLICY: LegalDocumentContent = {
  title: "Privacy Policy",
  effectiveDate: EFFECTIVE_DATE,
  intro:
    "devsgram is a social app for developers. This policy explains what information we collect when you use devsgram, how we use it, who can see it, and the choices you have, including deleting your account.",
  sections: [
    {
      heading: "Information you give us",
      bullets: [
        "Account details: your email address, username and password. Passwords are stored only as a one-way Argon2 hash; we never see or store the password itself.",
        "Profile details: your profile photo, bio and, if you build one, your portfolio.",
        "Content you create: commits (including code, images and files), loops, stories, comments, likes, follows, community commits, direct messages and daily challenge answers.",
      ],
    },
    {
      heading: "Information created as you use devsgram",
      bullets: [
        "Activity that powers features, such as your streak, XP, challenge history, community memberships and roles.",
        "Participation in live audio rooms, such as which room you joined and your role in it. Audio is streamed live and is not recorded.",
        "Reports you make (what you reported and the reason you chose) and the accounts you block.",
        "Basic technical information needed to run the service, such as timestamps of your actions and request logs kept by our hosting provider.",
      ],
    },
    {
      heading: "Information stored on your device",
      paragraphs: [
        "devsgram stores your sign-in token in your device's secure storage (or your browser's local storage on the web) so you stay signed in. Your recent searches are kept only on your device and are never sent to us.",
      ],
    },
    {
      heading: "How we use information",
      bullets: [
        "To run devsgram: create your account, show your content where you choose to post it, deliver messages, and keep streaks and leaderboards up to date.",
        "To generate AI commit intelligence, described below.",
        "To show ads in the iOS and Android apps, described below.",
        "To keep devsgram safe, including preventing abuse and enforcing our Terms of Service.",
      ],
      paragraphs: [
        "We do not sell your personal information. We don't share your commits, messages, email address or profile details with advertisers.",
      ],
    },
    {
      heading: "AI features",
      paragraphs: [
        "When you publish a commit, or ask devsgram to explain a commit's code, the commit's title and content are sent to Anthropic's Claude API to detect the programming language and generate a summary, tags or an explanation. Avoid putting secrets such as API keys or passwords in commits.",
      ],
    },
    {
      heading: "Ads",
      paragraphs: [
        'The devsgram iOS and Android apps show ads, labelled "Sponsored", in the feed, Discover and stories. The web version does not show ads. Ads are served by Google AdMob, which may fill an ad from Google or from Meta Audience Network.',
        "To choose, show and measure ads, and to prevent ad fraud, these ad networks collect information directly from your device: your device's advertising identifier (only if you allow it), IP address, device type, operating system, app version and how you interact with the ads you see. They use it as described in their own policies: Google's at policies.google.com/technologies/partner-sites and Meta's at facebook.com/privacy/policy.",
        "Where the law requires it, including in the European Economic Area, the UK and Switzerland, we ask for your consent before ads use your information, and you can change your choice at any time in Profile → Settings → Ad privacy choices. On iOS, ads can use your device's advertising identifier only if you allow tracking when asked; you can change this in your device's Settings under Privacy & Security → Tracking. On Android, you can reset or delete your advertising ID in your device's settings. Saying no doesn't remove ads, it makes them less personalised.",
      ],
    },
    {
      heading: "Who can see your information",
      bullets: [
        "Other users can see your public profile (username, photo, bio, verification badge, streak, XP and follower counts), your published commits and loops, and your stories for 24 hours after you post them.",
        "Commits in a community channel are visible to that community's members.",
        "Direct messages are visible to the people in the conversation. They are stored on our servers and are not end-to-end encrypted.",
        "Your email address and password hash are never shown to other users.",
        "If you report something, the person you reported is not told who reported them. If you block someone, they are not notified.",
      ],
    },
    {
      heading: "Service providers",
      paragraphs: [
        "We rely on a small number of providers who process information only to run devsgram for us: Render (servers), Neon (database), Microsoft Azure Blob Storage (photos, videos and files you upload), Anthropic (AI features) and LiveKit (live audio rooms). Ad networks (Google AdMob and Meta Audience Network) collect information for ads as described in the Ads section above. Your information may be processed in countries other than the one you live in.",
      ],
    },
    {
      heading: "Keeping and deleting your information",
      paragraphs: [
        "We keep your information for as long as your account exists. You can delete your account at any time from Profile → Settings → Delete account.",
        WHAT_DELETION_REMOVES,
      ],
    },
    {
      heading: "Security",
      paragraphs: [
        "Data is sent over encrypted connections and passwords are hashed. No system is perfectly secure, so please use a password you don't use anywhere else.",
      ],
    },
    {
      heading: "Your choices and rights",
      bullets: [
        "Edit your profile photo and bio at any time.",
        "Delete individual commits, or your whole account, from inside the app.",
        "Choose how ads use your information, as described in the Ads section above.",
        "Ask for a copy of your information, or ask a question about how it's handled, using the contact details below. Depending on where you live, you may have additional rights under laws such as the GDPR or CCPA.",
      ],
    },
    {
      heading: "Children",
      paragraphs: [
        "devsgram is not intended for children under 13, or under the minimum age for using online services without parental consent where you live. We don't knowingly collect information from them, and we delete accounts we learn belong to them.",
      ],
    },
    {
      heading: "Changes to this policy",
      paragraphs: [
        "If we change this policy, we'll update the effective date above and, for significant changes, let you know in the app before they take effect.",
      ],
    },
    contactSection,
  ],
};

export const TERMS_OF_SERVICE: LegalDocumentContent = {
  title: "Terms of Service",
  effectiveDate: EFFECTIVE_DATE,
  intro:
    "These terms are an agreement between you and devsgram. By creating an account or using devsgram, you agree to them and to our Privacy Policy. If you don't agree, please don't use devsgram.",
  sections: [
    {
      heading: "Who can use devsgram",
      paragraphs: [
        "You must be at least 13 years old, or the minimum age for using online services without parental consent where you live, and able to form a binding agreement.",
      ],
    },
    {
      heading: "Your account",
      bullets: [
        "Give accurate information when you sign up and keep your password private.",
        "You're responsible for activity on your account. Tell us if you think someone else has accessed it.",
        "One person, one account. Don't impersonate anyone or create accounts to get around a suspension.",
      ],
    },
    {
      heading: "Your content",
      paragraphs: [
        "You keep ownership of what you post. By posting, you give devsgram a worldwide, non-exclusive, royalty-free license to host, store, display and distribute that content only as needed to operate and improve the service. The license ends when you delete the content or your account.",
        "Other users can view what you share, but these terms don't grant them a license to reuse your code. If you want others to reuse it, state a license in your commit.",
        "Only post content you have the right to share, and never post secrets, credentials or other people's private information.",
      ],
    },
    {
      heading: "Acceptable use",
      paragraphs: ["Don't use devsgram to:"],
      bullets: [
        "Post anything illegal, or content that harasses, threatens, bullies or promotes hate against people.",
        "Share sexual content, graphic violence, or content that exploits minors in any way.",
        "Spam, run scams, or share malware or code meant to harm people or systems.",
        "Scrape the service, access it through unauthorized means, or interfere with its security or operation.",
        "Infringe anyone's copyright, trademark or other rights.",
      ],
    },
    {
      heading: "Reporting and blocking",
      paragraphs: [
        "devsgram has no tolerance for objectionable content or abusive users. You can report any commit, loop, story or message, or a whole account, from its ••• menu (long-press a message to report it), and block any account so you no longer see each other's profiles or content and they can't message you.",
        "We review reports and remove content that breaks these terms, and we may suspend or close the accounts responsible. You can see and undo your blocks in Settings → Blocked accounts.",
      ],
    },
    {
      heading: "Communities and live rooms",
      paragraphs: [
        "Community owners and moderators can manage their communities, including removing members and commits. They must follow these terms too. Live audio rooms are not recorded, but other participants can hear everything said in them.",
      ],
    },
    {
      heading: "AI features",
      paragraphs: [
        "AI-generated summaries, tags and explanations can be wrong or incomplete. Treat them as a starting point and check anything important yourself.",
      ],
    },
    {
      heading: "Ads",
      paragraphs: [
        'devsgram is free to use and is supported by ads, which appear in the iOS and Android apps marked "Sponsored". Ads come from third-party advertisers; we don\'t endorse what they offer, and anything you buy or sign up for through an ad is between you and the advertiser. The Privacy Policy explains what information ads use and how to change your choices.',
      ],
    },
    {
      heading: "Moderation and ending your access",
      paragraphs: [
        "We may remove content or suspend or close accounts that break these terms or put other people at risk. You can stop using devsgram and delete your account at any time from Profile → Settings → Delete account.",
      ],
    },
    {
      heading: "Disclaimers",
      paragraphs: [
        'devsgram is provided "as is" and "as available". To the extent the law allows, we make no warranties that it will be uninterrupted, error-free or fit for a particular purpose. Content is posted by users; we don\'t endorse it and aren\'t responsible for it.',
      ],
    },
    {
      heading: "Limitation of liability",
      paragraphs: [
        "To the extent the law allows, devsgram is not liable for indirect, incidental, special, consequential or punitive damages, or for lost data, profits or goodwill, arising from your use of the service. Nothing in these terms limits liability that cannot be limited by law.",
      ],
    },
    {
      heading: "Changes to these terms",
      paragraphs: [
        "We may update these terms as devsgram changes. We'll update the effective date above and, for significant changes, tell you in the app. Continuing to use devsgram after changes take effect means you accept them.",
      ],
    },
    contactSection,
  ],
};

// The public "how to delete your account" page app stores ask for: it has to
// work for someone who no longer has the app installed.
export const ACCOUNT_DELETION: LegalDocumentContent = {
  title: "Delete your devsgram account",
  effectiveDate: EFFECTIVE_DATE,
  intro:
    "You can delete your devsgram account and its data at any time. Here's how, and what deleting it removes.",
  sections: [
    {
      heading: "Delete it in the app",
      bullets: [
        "Open devsgram and sign in.",
        "Go to Profile, then Settings, then Delete account.",
        "Enter your password to confirm.",
      ],
    },
    {
      heading: "What gets deleted",
      paragraphs: [WHAT_DELETION_REMOVES],
    },
    {
      heading: "If you can't use the app",
      paragraphs: [
        `If you no longer have the app or can't sign in, ask us to delete your account through ${LEGAL_CONTACT_URL}. Give your username, but don't post your email address, password or other personal details in a public issue: ask for a private contact channel and we'll confirm the account is yours there before deleting it.`,
      ],
    },
    contactSection,
  ],
};
