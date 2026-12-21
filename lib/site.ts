/**
 * Business details used across the site. Everything in [brackets] is a
 * placeholder: replace it here and it changes everywhere.
 */
export const site = {
  name: "Flex Media",
  url: "https://flexmedia.example", // TODO: your real domain once you have one
  city: "[City]", // TODO: e.g. Lagos
  tagline: "Your moments, beautifully kept.", // TODO: confirm or replace
  description:
    "Flex Media photographs weddings, events, portraits, convocations and businesses, and delivers every client's photos in a private online gallery.",

  // The welcome paragraph under FLEX MEDIA. {word} is where the cycling word
  // (weddings, portraits, convocations, brands) sits. TODO: your own words.
  welcome:
    "Welcome to Flex Media. We photograph {word} across [City] and beyond, with a calm, easy way of working that lets people be themselves in front of the camera. Every shoot is edited with care and delivered to a private online gallery you can open on your phone, share with family, and download in full quality whenever you are ready.",
  cyclingWords: ["weddings", "portraits", "convocations", "brands"],

  closingHeadline: "Let's make photos you'll keep for life.",
  // Number of projects delivered. TODO: set it, e.g. 350. null shows a placeholder.
  projectsDelivered: null as number | null,

  // WhatsApp numbers. `number` is the international format wa.me needs
  // (digits only, no "+", no leading 0); `display` is how it reads on the page.
  // The first one is used by every "WhatsApp" button on the site.
  whatsappNumbers: [
    { number: "2349012647010", display: "0901 264 7010" },
    { number: "2347042587718", display: "0704 258 7718" },
  ],
  whatsappGreeting: "Hi Flex Media, I want to book a shoot",

  instagramHandle: "@flexmedia03",
  instagramUrl: "https://instagram.com/flexmedia03",
  email: "isaacwanogho@gmail.com",

  // Shown in the "Pay" panel. Bank transfer details only: the site never asks for card details.
  payment: {
    bankName: "[Bank name]", // TODO
    accountName: "[Account name]", // TODO
    accountNumber: "[Account number]", // TODO
  },

};

/** Opens a WhatsApp chat with a pre-filled message (main number unless another is given). */
export function whatsappLink(message: string = site.whatsappGreeting, number: string = site.whatsappNumbers[0].number) {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
