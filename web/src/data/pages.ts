// The words of the inner pages: questions, plans and the language list, kept apart from the markup
// so a page is only its layout. Prices here are the fallback; the live ones come from our server.

export type QA = [string, string];

export const DOWNLOAD_FAQ: QA[] = [
  ["My computer asks me to confirm before it opens. Is that normal?", "Yes. The first time you open an app downloaded from the internet, your computer may ask you to confirm it. On a Mac, open System Settings, then Privacy &amp; Security, and click Open Anyway next to SUBXVoice. On Windows, click More info, then Run anyway. You only do this once."],
  ["What does the app ask for when it opens?", "The microphone, so it can hear you, and the access it needs to type where your cursor is and to hear your key. It asks for each one as you set it up, and says why. <a href=\"/privacy/\">What happens to your data</a>."],
  ["How does it stay up to date?", "It checks for new versions by itself and tells you when one is ready. Your account, languages and dictionary carry over."],
  ["What do I need?", "A Mac with macOS 14 or later (Apple silicon or Intel), or a PC with Windows 10 or 11. Any microphone, including the built-in one, and an internet connection while you talk."],
];

export const MAC_FAQ: QA[] = [
  ["Which Macs does it run on?", "Any Mac with macOS 14 Sonoma or later, with Apple silicon (M1 and newer) or an Intel processor."],
  ["Which key do I hold?", "fn, by default, to write. You can change it, and choose your Buddy key, in Settings. Double-tap fn to keep talking hands-free."],
  ["Why does it ask for Accessibility and Input Monitoring?", "Accessibility lets SUBXVoice type the text into the app you're using; Input Monitoring lets it notice the key you hold. It does not read what you type."],
  ["Can I use my AirPods or iPhone as the microphone?", "Yes. Pick any microphone in Settings, with a live level so you can see it hears you."],
  ["Does it take meeting notes?", "Yes, on macOS 15 or later. In Zoom, Meet, Teams, WhatsApp or any other call, SUBXVoice records on your Mac, with no bot joining, and writes up who said what, the decisions and the next steps, in English. You can ask questions about the meeting afterwards and export the notes as a PDF, a Word file or Markdown."],
];

export const MAC_GROUPS: [string, string, [string, string][]][] = [
  ["On your Mac", "What you get", [
    ["Every Mac app", "It types into whatever has your cursor, so there is nothing to copy and paste and no window to switch to."],
    ["Cleaner than dictation", "Fillers, repeats and false starts are dropped, punctuation and lists are added, and your last change of mind is the one kept."],
    ["Background voices left out", "Only your voice gets written. The TV, the café and the colleague on a call stay out of your email."],
    ["Lives in the menu bar", "Today's usage, your microphone, languages and the last dictation, one click away. A small pill shows when it listens."],
    ["Learns your words", "Correct a name once after it's typed, and it's spelled your way from then on."],
    ["Private by design", "Recordings and history stay on your Mac. Your voice is turned into text, never stored."],
  ]],
  ["Buddy", "Ask, and it gets done", [
    ["Your mail", "\u201cAnything from the bank this week?\u201d It reads, sums up and answers, and writes replies the way you write."],
    ["Your calendar", "\u201cMove standup to eleven and tell the team.\u201d It finds the time, moves the meeting and lets people know."],
    ["900+ apps", "Slack, Jira, Notion, Linear, GitHub and hundreds more. Connect once, then just ask."],
    ["Selected text", "Select a paragraph, say \u201cmake this shorter\u201d, and it's rewritten in place in under a second."],
    ["Your screen, explained", "Ask about a chart, a diagram or code, and Buddy talks you through it, drawing on the screen as it goes."],
    ["Asks before it sends", "Anything that goes to other people waits for your yes, and you can change it first. Every step shows in the pill."],
  ]],
  ["Beyond typing", "Your meetings and your day, too", [
    ["Meeting notes, no bot", "In Zoom, Meet, Teams, WhatsApp or any call, it records on your Mac and writes up who said what, what was decided and what comes next."],
    ["Ask your meeting", "Ask what was decided or what you have to do, and get the answer from what was said. Missed a bit? Tap “What did I miss?” while it runs."],
    ["Notes that fit the meeting", "An interview, a standup, a client call or a class: the notes take its shape. Export them as a PDF, a Word file or Markdown for Notion."],
    ["Your day in one place", "Your Google and Mac calendars together, meetings found in your email, a reminder with Join, and one tap to tell everyone you're running late."],
    ["Snippets", "Say \u201cmy address\u201d or any phrase you choose, and the whole text you saved for it goes in."],
    ["A teleprompter by the camera", "Your script rolls just under the camera as you speak, so you read while looking at the lens, and it stays out of screen sharing."],
  ]],
];

export const WIN_FAQ: QA[] = [
  ["Which versions of Windows does it run on?", "Windows 10 and Windows 11."],
  ["Which key do I hold?", "One you choose in Settings. Hold it while you talk, and let go to have it typed."],
  ["Does it work in every app?", "Yes: anything with a text field, from Outlook and Teams to Word, the browser and code editors."],
];

export const WIN_POINTS: [string, string][] = [
  ["Every Windows app", "It types into whatever has your cursor, from email and chat to documents and the browser, so there is nothing to copy and paste."],
  ["Cleaner than dictation", "Fillers, repeats and false starts are dropped, punctuation and lists are added, and your last change of mind is the one kept."],
  ["60 languages", "Speak the languages you use every day, even two in one sentence. <a href=\"/languages/\">See them all</a>."],
  ["Hindi and English together", "Mix Hindi and English and get it written in English letters, the way you text. <a href=\"/hinglish/\">How it works</a>."],
  ["One account everywhere", "Sign in with Google or your email; your languages, styles and dictionary follow you between your computers."],
  ["Your words stay yours", "What you say is turned into text and never stored on our servers. Our logs never contain your words."],
];

export const HINGLISH_FAQ: QA[] = [
  ["What is Hinglish voice typing?", "Speaking Hindi and English mixed together, the way many people talk every day, and getting it written in English letters: the Hindi words spelled the way people text them, the English words left as they are."],
  ["Can I get Hindi in Devanagari instead?", "Yes. With Hinglish off and Hindi chosen as a language, Hindi is written in Devanagari (\u0939\u093f\u0928\u094d\u0926\u0940) and English in English."],
  ["Does it translate what I say?", "No. Your words are written the way you said them. Nothing is translated unless you ask SUBXVoice to write everything in one language."],
  ["Which other Indian languages does it understand?", "Bengali, Gujarati, Kannada, Malayalam, Marathi, Punjabi, Tamil, Telugu and Urdu, along with Hindi and English."],
];

export const PRICES = { pro: { month: 18, year: 15 }, power: { month: 27, year: 22 } };

export type Plan = { id: string; name: string; for: string; words: string; points: string[]; cta: [string, string]; note?: string; per?: string; price?: string };
export const PLANS: Plan[] = [
  { id: "free", name: "Free", for: "To try it, or for light use.", price: "zero", words: "Dictation, Buddy and meeting notes, free every day", points: ["Every language and every feature", "Buddy and your connected apps", "Learns your names and words"], cta: ["Download free", "/download/"] },
  { id: "pro", name: "Plus", for: "For writing by voice every day.", words: "Enough for a full working day, every day", points: ["Everything in Free, with much more of it", "More connected apps, routines and meetings", "Priority support", "New features first"], cta: ["Start 14 days free", "/download/"], note: "No card needed. Upgrade any time in the app." },
  { id: "power", name: "Team", for: "For teams that work by voice.", words: "The most of everything, for each person", points: ["Everything in Plus, with even more of it", "One shared team dictionary", "One bill for the whole team", "Add and remove people any time"], cta: ["Start a team", "/download/"], note: "Choose Team in the app, in Settings, under Plan.", per: "per person" },
  { id: "team", name: "Enterprise", for: "For larger companies.", price: "Let's talk", words: "As much as your company needs", points: ["Everything in Team", "Help setting it up for everyone", "Invoices and terms that fit your company"], cta: ["Talk to us", "mailto:support@subxvoice.app?subject=SUBXVoice%20Enterprise"] },
];

export const COMPARE: [string, [string, ...(number | string)[]][]][] = [
  ["Dictation", [["Works in any app, on Mac and Windows", 1, 1, 1, 1], ["60 languages, mixed in one sentence", 1, 1, 1, 1], ["Hindi in English letters, or in Devanagari", 1, 1, 1, 1], ["How much you can use", "Enough to try everything", "A full working day", "Even more, per person", "Set for your company"]]],
  ["Buddy", [["Gets tasks done when you ask out loud", 1, 1, 1, 1], ["Works with 900+ apps you connect", 1, 1, 1, 1], ["Meeting notes sent to everyone", 1, 1, 1, 1], ["Routines and work in the background", 1, 1, 1, 1]]],
  ["Writing", [["Fillers removed, self-corrections fixed", 1, 1, 1, 1], ["A style for chats, work and email", 1, 1, 1, 1], ["A dictionary that learns your words", 1, 1, 1, 1], ["Your own instructions", 1, 1, 1, 1]]],
  ["Privacy", [["Recordings stay on your computer", 1, 1, 1, 1], ["Nothing you say is stored on our server", 1, 1, 1, 1]]],
  ["Support and teams", [["Help by email", 1, 1, 1, 1], ["Priority support", 0, 1, 1, 1], ["Shared team dictionary", 0, 0, 1, 1], ["One bill, people managed in one place", 0, 0, 1, 1], ["Setup help, invoices, company terms", 0, 0, 0, 1]]],
];

export const PRICING_FAQ: QA[] = [
  ["How does the free trial work?", "Every new account gets 14 days of Plus, starting the first time you use the app. No card is needed. When it ends you move to the Free plan, unless you choose another."],
  ["What happens if I use a lot in one day?", "Every plan comes back fresh each day. If you reach what your plan includes for the day, that part pauses until midnight, your time, and the app tells you. Nothing you wrote is lost, and you can upgrade from the app at any time."],
  ["How do I pay?", "In the app, from Settings, by card, or with UPI in India. Payments are secure, and your invoices come by email."],
  ["Can I pay once, without autopay?", "Yes. In the app, choose Pay once to buy Plus for one month or one year, or Team for as many people as you need. Nothing renews by itself: your plan ends when that time runs out, and you can pay again at any time to add more."],
  ["How is a team billed?", "On autopay, the team starts with just you. Each person you add is billed from the day they join, for the rest of that billing period, with no limit on how many. Someone you remove stops being billed at once; days already paid for are not refunded. A team paid once is for the number of people you choose, and more seats are paid for the time it has left."],
  ["Can I cancel?", "Yes, at any time, from the app. You keep your plan until the end of the period you paid for, and you are not charged again."],
  ["Why are prices different in some countries?", "Prices are set to be fair where you live, and shown in your currency. The price you see is the price you pay."],
  ["Is what I say stored anywhere?", "Recordings stay on your computer. Our server turns your speech into text and keeps none of it."],
];

// The server's list (subxvoice-api src/language.ts SUPPORTED_LANGUAGES): code, English name, own name.
export const LANGUAGES: [string, string, string][] = [["af","Afrikaans","Afrikaans"],["sq","Albanian","shqip"],["ar","Arabic","العربية"],["az","Azerbaijani","azərbaycan"],["eu","Basque","euskara"],["be","Belarusian","беларуская"],["bn","Bengali","বাংলা"],["bs","Bosnian","bosanski"],["bg","Bulgarian","български"],["ca","Catalan","català"],["zh","Chinese","中文"],["hr","Croatian","hrvatski"],["cs","Czech","čeština"],["da","Danish","dansk"],["nl","Dutch","Nederlands"],["en","English","English"],["et","Estonian","eesti"],["fi","Finnish","suomi"],["fr","French","français"],["gl","Galician","galego"],["de","German","Deutsch"],["el","Greek","Ελληνικά"],["gu","Gujarati","ગુજરાતી"],["he","Hebrew","עברית"],["hi","Hindi","हिन्दी"],["hu","Hungarian","magyar"],["id","Indonesian","Indonesia"],["it","Italian","italiano"],["ja","Japanese","日本語"],["kn","Kannada","ಕನ್ನಡ"],["kk","Kazakh","қазақ тілі"],["ko","Korean","한국어"],["lv","Latvian","latviešu"],["lt","Lithuanian","lietuvių"],["mk","Macedonian","македонски"],["ms","Malay","Melayu"],["ml","Malayalam","മലയാളം"],["mr","Marathi","मराठी"],["no","Norwegian","norsk"],["fa","Persian","فارسی"],["pl","Polish","polski"],["pt","Portuguese","português"],["pa","Punjabi","ਪੰਜਾਬੀ"],["ro","Romanian","română"],["ru","Russian","русский"],["sr","Serbian","српски"],["sk","Slovak","slovenčina"],["sl","Slovenian","slovenščina"],["es","Spanish","español"],["sw","Swahili","Kiswahili"],["sv","Swedish","svenska"],["tl","Filipino","Filipino"],["ta","Tamil","தமிழ்"],["te","Telugu","తెలుగు"],["th","Thai","ไทย"],["tr","Turkish","Türkçe"],["uk","Ukrainian","українська"],["ur","Urdu","اردو"],["vi","Vietnamese","Tiếng Việt"],["cy","Welsh","Cymraeg"]];
