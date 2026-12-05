/**
 * The single declaration of every editable scalar on the public site.
 *
 * This registry drives three things at once:
 *   1. the admin form for a page (rendered from the field list),
 *   2. the seed (every field becomes a ContentBlock row),
 *   3. the offline fallback (defaultValue is served when the DB is down, and
 *      fills any key that has been added but not yet saved).
 *
 * Adding a field here is all it takes for it to appear in the dashboard.
 */

export type FieldType =
  | "text"
  | "textarea"
  | "url"
  | "image"
  | "email"
  | "phone";

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  defaultValue: string;
  hint?: string;
}

export interface SectionDef {
  section: string;
  label: string;
  fields: FieldDef[];
}

export interface PageDef {
  page: string;
  label: string;
  description: string;
  sections: SectionDef[];
}

export const contentRegistry: PageDef[] = [
  {
    page: "home",
    label: "Home",
    description: "Hero text, portrait images and the What I Offer heading.",
    sections: [
      {
        section: "hero",
        label: "Hero",
        fields: [
          {
            key: "typewriter1",
            label: "Typewriter line 1",
            type: "text",
            defaultValue: "I'm Mohamad",
          },
          {
            key: "typewriter2",
            label: "Typewriter line 2",
            type: "text",
            defaultValue: "Front-end Dev",
          },
          {
            key: "paragraph1",
            label: "Paragraph 1",
            type: "textarea",
            defaultValue:
              "A passionate front-end developer on a journey to craft beautiful and functional web experiences. I'm constantly learning and experimenting to bring ideas to life through code.",
          },
          {
            key: "paragraph2",
            label: "Paragraph 2",
            type: "textarea",
            defaultValue:
              "While I may be new to the field, I've already built several projects that showcase my ability to turn concepts into reality. Every challenge I tackle teaches me something new, and I'm excited to grow with every line of code I write.",
          },
          {
            key: "paragraph3",
            label: "Paragraph 3",
            type: "textarea",
            defaultValue:
              "I focus on clean, responsive design and intuitive user experiences. My goal is to create websites that not only look great but feel great to use.",
          },
          {
            key: "paragraph4",
            label: "Paragraph 4",
            type: "textarea",
            defaultValue:
              "If you want to collaborate, chat, or simply geek out over front-end development, feel free to connect!",
          },
          {
            key: "cvUrl",
            label: "CV download URL",
            type: "url",
            defaultValue:
              "https://server17.serverha.net:2083/cpsess7009697154/download?skipencode=1&file=%2fhome%2fcoffeede%2fMohamadAbdolahiResume%20%283%29.pdf",
          },
          {
            key: "cvLabel",
            label: "CV button label",
            type: "text",
            defaultValue: "Download CV (resume)",
          },
          {
            key: "contactLabel",
            label: "Contact button label",
            type: "text",
            defaultValue: "Contact",
          },
          {
            key: "imageLight",
            label: "Portrait (light theme)",
            type: "image",
            defaultValue: "/ligh-mohamad.jpg",
          },
          {
            key: "imageDark",
            label: "Portrait (dark theme)",
            type: "image",
            defaultValue: "/SnapBG.ai_1746638530893.png",
          },
        ],
      },
      {
        section: "offer",
        label: "What I Offer",
        fields: [
          {
            key: "heading",
            label: "Section heading",
            type: "text",
            defaultValue: "What I Offer",
          },
        ],
      },
    ],
  },
  {
    page: "about",
    label: "About",
    description: "Biography, quote, and the section headings.",
    sections: [
      {
        section: "bio",
        label: "Biography",
        fields: [
          {
            key: "heading",
            label: "Heading",
            type: "text",
            defaultValue: "BIOGRAPHY",
          },
          {
            key: "body",
            label: "Body",
            type: "textarea",
            defaultValue:
              "Hi, I'm Mohamad—a passionate and motivated junior front-end developer with 1.5 experience with a keen eye for design and functionality. My journey into web development started with a curiosity for how websites are built, which quickly transformed into a love for crafting clean, responsive, and user-friendly interfaces. Though I'm still early in my career, I've built several projects that showcase my skills in Git, Tailwind, and JavaScript, as well as frameworks like React and Next. Each project I work on pushes me to refine my abilities and embrace the latest trends in web development. I thrive on solving problems, learning new technologies, and bringing creative ideas to life. Whether it's optimizing performance, enhancing accessibility, or designing seamless user experiences, I'm eager to grow and contribute to meaningful projects. Let's build something amazing together! Feel free to check out my work and connect with me.",
          },
          {
            key: "quote",
            label: "Quote",
            type: "textarea",
            defaultValue:
              "Programming is not about typing, it's about thinking. Code is just a way to express our thoughts to the machine",
          },
        ],
      },
      {
        section: "experience",
        label: "Experience section",
        fields: [
          {
            key: "heading",
            label: "Heading",
            type: "text",
            defaultValue: "EXPERIENCE",
          },
        ],
      },
      {
        section: "skills",
        label: "Skills section",
        fields: [
          {
            key: "heading",
            label: "Heading",
            type: "text",
            defaultValue: "SKILLS",
          },
        ],
      },
    ],
  },
  {
    page: "portfolio",
    label: "Portfolio",
    description: "Page header and the hire call-to-action.",
    sections: [
      {
        section: "header",
        label: "Header",
        fields: [
          {
            key: "heading",
            label: "Heading",
            type: "text",
            defaultValue: "My Works",
          },
        ],
      },
      {
        section: "hire",
        label: "Hire call-to-action",
        fields: [
          {
            key: "heading",
            label: "Heading",
            type: "text",
            defaultValue: "Do you have a project?",
          },
          {
            key: "circleText",
            label: "Rotating circle text",
            type: "text",
            defaultValue: "Front-end Developer and UI Designer",
          },
          {
            key: "buttonLabel",
            label: "Button label",
            type: "text",
            defaultValue: "Tell me",
          },
        ],
      },
    ],
  },
  {
    page: "contact",
    label: "Contact",
    description: "Contact card details and the form copy.",
    sections: [
      {
        section: "card",
        label: "Contact card",
        fields: [
          {
            key: "heading",
            label: "Heading",
            type: "text",
            defaultValue: "Contact me",
          },
          {
            key: "subheading",
            label: "Subheading",
            type: "text",
            defaultValue: "I'm available . Don't hesitate to reach out!",
          },
          {
            key: "whatsapp",
            label: "WhatsApp number",
            type: "phone",
            defaultValue: "989333449036",
            hint: "Digits only, used to build the wa.me link.",
          },
          {
            key: "whatsappLabel",
            label: "WhatsApp display text",
            type: "text",
            defaultValue: "(+98) 933 344 9036",
          },
          {
            key: "email",
            label: "Email",
            type: "email",
            defaultValue: "mohamad.sh.a9036@gmail.com",
          },
        ],
      },
      {
        section: "form",
        label: "Form copy",
        fields: [
          {
            key: "messageLabel",
            label: "Message field label",
            type: "text",
            defaultValue: "Your message:",
          },
          {
            key: "messagePlaceholder",
            label: "Message placeholder",
            type: "text",
            defaultValue: "Write your message here...",
          },
          {
            key: "emailLabel",
            label: "Email field label",
            type: "text",
            defaultValue: "Your email address:",
          },
          {
            key: "submitLabel",
            label: "Submit button label",
            type: "text",
            defaultValue: "Send Message",
          },
          {
            key: "successMessage",
            label: "Success message",
            type: "text",
            defaultValue: "Your message has been sent successfully!",
          },
          {
            key: "errorMessage",
            label: "Error message",
            type: "text",
            defaultValue: "Something went wrong. Please try again.",
          },
        ],
      },
    ],
  },
  {
    page: "global",
    label: "Global",
    description: "Navbar labels and site-wide SEO metadata.",
    sections: [
      {
        section: "nav",
        label: "Navbar labels",
        fields: [
          { key: "home", label: "Home", type: "text", defaultValue: "Home" },
          { key: "about", label: "About", type: "text", defaultValue: "About" },
          {
            key: "portfolio",
            label: "Portfolio",
            type: "text",
            defaultValue: "Portfolio",
          },
          {
            key: "contact",
            label: "Contact",
            type: "text",
            defaultValue: "Contact",
          },
        ],
      },
      {
        section: "meta",
        label: "SEO metadata",
        fields: [
          {
            key: "siteTitle",
            label: "Site title",
            type: "text",
            defaultValue: "Mohamad Abdolahi Portfolio App",
          },
          {
            key: "siteDescription",
            label: "Site description",
            type: "textarea",
            defaultValue: "Front end developer portfolio app",
          },
        ],
      },
    ],
  },
];

/** Every field for a page, flattened. */
export function getPageFields(page: string): Array<{
  section: string;
  field: FieldDef;
}> {
  const def = contentRegistry.find((p) => p.page === page);
  if (!def) return [];

  return def.sections.flatMap((s) =>
    s.fields.map((field) => ({ section: s.section, field })),
  );
}

/** The `section.key` -> defaultValue map used as the offline fallback. */
export function getPageDefaults(page: string): Record<string, string> {
  const defaults: Record<string, string> = {};
  for (const { section, field } of getPageFields(page)) {
    defaults[`${section}.${field.key}`] = field.defaultValue;
  }
  return defaults;
}

export function getPageDef(page: string): PageDef | undefined {
  return contentRegistry.find((p) => p.page === page);
}
