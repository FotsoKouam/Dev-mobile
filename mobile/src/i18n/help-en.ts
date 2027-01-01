import type { helpFr } from './help-fr';

/** Help section content in English. Same shape as help-fr.ts (checked by TypeScript). */
export const helpEn: typeof helpFr = {
  guideIntro: 'Five steps to get started with CampusIA.',
  guideStart: 'Ask a question',
  guide: [
    {
      title: 'Ask your question',
      body: 'Type your question in the Chat tab. It must be between 3 and 500 characters long. A precise question gets a better answer.',
    },
    {
      title: 'Check the references',
      body: 'Below each answer, the references show the document and page that were used. Tap a reference to read the cited passage.',
    },
    {
      title: 'Read the documents',
      body: 'The Documents tab lists the ones you can access. Tap a document to open it: it is then kept on your phone.',
    },
    {
      title: 'Organise your conversations',
      body: 'Create folders in the Conversations tab. The menu on the right of a conversation lets you move or delete it.',
    },
    {
      title: 'Work offline',
      body: 'Without a connection, you keep your recent conversations and the documents you already opened. A question asked offline is sent once the network is back.',
    },
  ],
  faqContact: 'Did not find your answer?',
  faq: [
    {
      question: "Where do the assistant's answers come from?",
      answer: 'Only from documents imported by your institution that you can access. The assistant does not search the Internet.',
    },
    {
      question: 'Why does the assistant find no answer?',
      answer: 'The information is probably not in the documents available to you. Try other words, or check the list in the Documents tab.',
    },
    {
      question: 'Can an answer be wrong?',
      answer: 'Yes, the assistant can make mistakes. Always check the cited passage before relying on an important answer.',
    },
    {
      question: 'How do I report a bad answer?',
      answer: 'Tap the flag below the answer, then choose the reason. Tap it again to cancel.',
    },
    {
      question: 'How do I find an important answer again?',
      answer: 'Tap the bookmark below the answer. You will find it in the side menu, under “Saved answers”.',
    },
    {
      question: 'Can I add my own documents?',
      answer: 'No. Only administrators add documents, from the web portal. If one is missing, ask your institution.',
    },
    {
      question: 'Does the app work without Internet?',
      answer: 'Partly. You can read your recent conversations and the documents you already opened. A new answer needs a connection.',
    },
    {
      question: 'How do I change the language or appearance?',
      answer: 'Open Settings, then Language or Appearance. The app is available in French and English, in light or dark mode.',
    },
    {
      question: 'What happens when I log out?',
      answer: 'Conversations and documents kept on this phone are erased, along with questions not sent yet. Your online conversations come back the next time you sign in.',
    },
  ],
  contactIntro: 'Choose a subject and describe your problem. Your mail app will open a pre-filled email that you can review before sending.',
  contactSubject: 'Subject',
  contactSubjects: { question: 'Question', bug: 'Technical problem', account: 'Account and access', other: 'Other' },
  contactMessage: 'Your message',
  contactPlaceholder: 'Explain what you were doing and what happened…',
  contactMessageRequired: 'Write your message (at least 10 characters).',
  contactSend: 'Prepare the email',
  contactNoAddress: 'The support address is not set yet: enter your administrator’s address in the email yourself.',
  contactFailed: 'No mail app could be opened on this phone.',
  terms: [
    {
      title: 'Purpose',
      body: 'CampusIA helps the students and staff of an institution find information in the documents made available to them. By using the app, you accept the terms below.',
    },
    {
      title: 'Access to the service',
      body: 'Access is reserved for people invited by their institution. Your account is personal: do not share it. The institution may change or withdraw your access.',
    },
    {
      title: "The assistant's answers",
      body: 'Answers are generated automatically from the documents and may contain errors. They replace neither the official documents nor the advice of your institution. Check the cited references.',
    },
    {
      title: 'Proper use',
      body: "Do not write sensitive information (passwords, health, another person's data) in your questions. Do not try to access documents that are not meant for you or to disrupt the service.",
    },
    {
      title: 'Documents',
      body: 'Documents remain the property of their authors or institution. They are for your personal use as part of your studies or work.',
    },
    {
      title: 'Availability',
      body: 'The app may be interrupted for maintenance or by a failure. Its features and these terms may change.',
    },
  ],
  legal: [
    {
      title: 'Publisher',
      body: 'CampusIA is a student project carried out at Institut Universitaire Saint Jean du Cameroun, in the 4th year of the engineering programme, Computer Science and Information Systems.',
    },
    { title: 'Hosting', body: "The app's server is hosted by Render." },
    {
      title: 'Data used',
      body: 'The app uses your name and email address, your conversations, your folders and your reports. The server also keeps a sign-in log for security.',
    },
    {
      title: 'Sign-in and artificial intelligence',
      body: "Sign-in goes through Google. To answer, your question and short document excerpts are sent to Google's Gemini service. Do not include sensitive information.",
    },
    {
      title: 'Data on this phone',
      body: 'Your recent conversations and opened documents are kept on this phone for offline use. They are erased when you log out.',
    },
    {
      title: 'Your requests',
      body: 'To view, correct or delete your data, write to us from “Contact support” or ask your institution.',
    },
  ],
};
