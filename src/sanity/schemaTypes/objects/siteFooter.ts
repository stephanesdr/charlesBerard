import { defineField, defineType } from "sanity";

/** Footer partagé de la Home et de la page About : accroche + coordonnées. */
export const siteFooter = defineType({
  name: "siteFooter",
  title: "Footer",
  type: "object",
  fields: [
    defineField({
      name: "tagline",
      title: "Accroche",
      type: "string",
    }),
    defineField({
      name: "phone",
      title: "Téléphone",
      type: "string",
      description: "Affiché tel quel ; le lien d’appel ne garde que les chiffres et le +.",
    }),
    defineField({
      name: "email",
      title: "E-mail",
      type: "string",
      validation: (rule) => rule.email(),
    }),
  ],
});
