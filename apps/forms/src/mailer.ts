import nodemailer from "nodemailer";

export interface Mail {
  to: string;
  subject: string;
  text: string;
}
export interface Mailer {
  send(mail: Mail): Promise<void>;
}

export function smtpMailer(url: string, from: string): Mailer {
  const transport = nodemailer.createTransport(url);
  return {
    async send(mail) {
      await transport.sendMail({ from, ...mail });
    },
  };
}

// DRAFT copy, for owner review before launch.
const TEXT = {
  lt: {
    subject: "Patvirtinkite naujienlaiškio prenumeratą",
    body: (link: string, days: number) =>
      `Sveiki,\n\nGavome prašymą šiuo el. pašto adresu prenumeruoti Generolo Jono Žemaičio Lietuvos karo akademijos naujienlaiškį.\n\nJei tai buvote jūs, patvirtinkite prenumeratą atidarę šią nuorodą:\n${link}\n\nNuoroda galioja ${days} d. Jei prenumeratos neprašėte, nieko daryti nereikia: nepatvirtintas adresas bus ištrintas.\n\nGenerolo Jono Žemaičio Lietuvos karo akademija\n`,
  },
  en: {
    subject: "Confirm your newsletter subscription",
    body: (link: string, days: number) =>
      `Hello,\n\nWe received a request to subscribe this email address to the newsletter of the General Jonas Žemaitis Military Academy of Lithuania.\n\nIf this was you, confirm the subscription by opening this link:\n${link}\n\nThe link is valid for ${days} days. If you did not ask for this, you need not do anything: an unconfirmed address is deleted.\n\nGeneral Jonas Žemaitis Military Academy of Lithuania\n`,
  },
} as const;

export function confirmationMail(to: string, locale: "lt" | "en", link: string, days: number): Mail {
  return { to, subject: TEXT[locale].subject, text: TEXT[locale].body(link, days) };
}

/** Notice to the admissions team. It says only that something arrived: no personal data ever goes into email. */
export function registrationNotice(to: string): Mail {
  return {
    to,
    subject: "Nauja registracija atrankai",
    text: "Svetainėje gauta nauja registracija atrankai. Duomenis rasite registracijų eksporte.\n",
  };
}

/** Notice to whoever answers contact messages. Only the topic: the message and its sender never go into email. */
export function contactNotice(to: string, topic: string): Mail {
  return {
    to,
    subject: "Nauja žinutė iš svetainės",
    text: `Svetainės kontaktų formoje gauta nauja žinutė (tema: ${topic}). Žinutę rasite žinučių eksporte.\n`,
  };
}
