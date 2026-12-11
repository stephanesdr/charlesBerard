import { defineArrayMember, defineField, defineType } from "sanity";

export const siteSettings = defineType({
  name: "siteSettings",
  title: "Paramètres du site",
  type: "document",
  fields: [
    defineField({
      name: "siteTitle",
      title: "Titre du site",
      type: "string",
      initialValue: "Charles Berard",
    }),
    defineField({
      name: "headerNavigation",
      title: "Navigation (boutons fixes)",
      type: "array",
      of: [defineArrayMember({ type: "navigationItem" })],
    }),
    defineField({
      name: "footer",
      title: "Footer (Home et About)",
      type: "siteFooter",
      description:
        "Accroche et coordonnées affichées en bas de la Home et de la page About. Tant que ce bloc est vide, le footer de la page About est repris.",
    }),
    defineField({
      name: "footerText",
      title: "Texte footer (autres pages)",
      type: "text",
      rows: 3,
      description: "Pages projet et Contact.",
    }),
    defineField({
      name: "footerLinks",
      title: "Liens footer (autres pages)",
      type: "array",
      of: [defineArrayMember({ type: "link" })],
      description: "Pages projet et Contact.",
    }),
    defineField({
      name: "seo",
      title: "SEO global",
      type: "seo",
    }),
  ],
  preview: {
    prepare() {
      return { title: "Paramètres du site" };
    },
  },
});
