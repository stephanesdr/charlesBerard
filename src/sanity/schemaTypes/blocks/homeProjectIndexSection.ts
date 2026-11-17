import { defineArrayMember, defineField, defineType } from "sanity";
import { ThListIcon } from "@sanity/icons";

export const homeProjectIndexSection = defineType({
  name: "homeProjectIndexSection",
  title: "Index projets",
  type: "object",
  icon: ThListIcon,
  fields: [
    defineField({
      name: "label",
      title: "Label colonne",
      type: "string",
      initialValue: "Projets",
    }),
    defineField({
      name: "projects",
      title: "Projets (index)",
      type: "array",
      hidden: true,
      deprecated: {
        reason: "L’ordre se règle dans Projets (ordre).",
      },
      of: [
        defineArrayMember({
          type: "reference",
          to: [{ type: "project" }],
        }),
      ],
      description:
        "Ancienne sélection de l’index. L’accueil affiche tous les projets publiés, dans l’ordre de « Projets (ordre) ».",
    }),
    defineField({
      name: "rows",
      title: "Lignes (legacy)",
      type: "array",
      of: [defineArrayMember({ type: "homeProjectRow" })],
      hidden: true,
      deprecated: {
        reason:
          "L’ordre se règle dans Projets (ordre). Un projet = un bloc sticky + rangées médias.",
      },
    }),
    defineField({
      name: "showSidebar",
      title: "Afficher la colonne latérale",
      type: "boolean",
      initialValue: false,
      hidden: true,
      deprecated: {
        reason: "L’index sticky n’utilise plus de colonne latérale Grilli.",
      },
    }),
    defineField({
      name: "sidebarLink",
      title: "Lien colonne latérale",
      type: "object",
      hidden: true,
      deprecated: {
        reason: "L’index sticky n’utilise plus de colonne latérale Grilli.",
      },
      fields: [
        defineField({
          name: "label",
          title: "Label",
          type: "string",
        }),
        defineField({
          name: "href",
          title: "URL",
          type: "string",
        }),
        defineField({
          name: "openInNewTab",
          title: "Nouvel onglet",
          type: "boolean",
        }),
      ],
    }),
    // Legacy — migré automatiquement côté frontend si `rows` est vide
    defineField({
      name: "columnLayout",
      title: "Grille (legacy)",
      type: "string",
      hidden: true,
      deprecated: { reason: "Utiliser les lignes (rows) pour composer l’index." },
    }),
    defineField({
      name: "projectSource",
      title: "Source (legacy)",
      type: "string",
      hidden: true,
      deprecated: { reason: "Utiliser les lignes (rows) pour composer l’index." },
    }),
    defineField({
      name: "items",
      title: "Projets (legacy)",
      type: "array",
      of: [defineArrayMember({ type: "homeProjectIndexItem" })],
      hidden: true,
      deprecated: { reason: "Utiliser les lignes (rows) pour composer l’index." },
    }),
  ],
  preview: {
    select: {
      label: "label",
    },
    prepare({ label }) {
      return {
        title: label || "Index projets",
        subtitle: "Ordre : Projets (ordre)",
      };
    },
  },
});
