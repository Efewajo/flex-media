/**
 * Business details used across the site. Everything in [brackets] is a
 * placeholder: replace it here and it changes everywhere.
 */
// Where Flex Media works. Used in the page title, the footer and the welcome paragraph.
const city = "Port Harcourt and Bowen";

export const site = {
  name: "Flex Media",
  url: "https://flexmedia.example", // TODO: your real domain once you have one
  city,
  tagline: "Your moments, beautifully kept.", // TODO: confirm or replace
  description:
    "Flex Media photographs weddings, events, portraits, convocations and businesses, and delivers every client's photos in a private online gallery.",

  // The welcome paragraph under FLEX MEDIA, about three lines. {word} is where the
  // cycling word (weddings, portraits, convocations, brands) sits. Edit freely.
  welcome:
    `Flex Media photographs {word} across ${city}, and anywhere else your day takes us. We keep things relaxed, so you can be yourself while we catch the moments that matter. Every photo is carefully edited and delivered to a private online gallery, ready to view, share and download.`,
  cyclingWords: ["weddings", "portraits", "convocations", "brands"],

  closingHeadline: "Let's make photos you'll keep for life.",
  // Number of projects delivered, shown above the footer. Update it as you go.
  projectsDelivered: 200 as number | null,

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
    bankName: "United Bank For Africa",
    accountName: "Isaac Onodjaefe",
    accountNumber: "2335664045",
    // WhatsApp number that receives proof of payment (international format, as above).
    proofNumber: "2347042587718",
  },

};

/** Opens a WhatsApp chat with a pre-filled message (main number unless another is given). */
export function whatsappLink(message: string = site.whatsappGreeting, number: string = site.whatsappNumbers[0].number) {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
