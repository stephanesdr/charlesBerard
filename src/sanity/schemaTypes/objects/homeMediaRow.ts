import { defineArrayMember, defineField, defineType } from "sanity";

export const homeMediaRow = defineType({
  name: "homeMediaRow",
  title: "Rangée médias (home)",
  type: "object",
  fields: [
    defineField({
      name: "layout",
      title: "Disposition",
      type: "string",
      options: {
        list: [
          { title: "1 média", value: "single" },
          { title: "2 médias", value: "pair" },
        ],
        layout: "radio",
      },
      initialValue: "single",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "media",
      title: "Médias",
      type: "array",
      of: [
        defineArrayMember({
          type: "image",
          options: { hotspot: true },
          fields: [
            defineField({ name: "alt", title: "Alt", type: "string" }),
          ],
        }),
        defineArrayMember({ type: "projectVideo" }),
      ],
      description: "Images ou vidéos. Les vidéos se lisent à la demande.",
      validation: (rule) => rule.max(2),
    }),
    defineField({
      name: "caption",
      title: "Légende",
      type: "text",
      rows: 3,
    }),
  ],
  preview: {
    select: {
      layout: "layout",
      caption: "caption",
      first: "media.0",
      firstPoster: "media.0.poster",
    },
    prepare({ layout, caption, first, firstPoster }) {
      // Une vidéo n’est pas une image : son poster sert de vignette.
      const media = first?._type === "projectVideo" ? firstPoster : first;
      return {
        title: layout === "pair" ? "Rangée paire" : "Rangée simple",
        subtitle: caption || "Sans légende",
        media: media?.asset ? media : undefined,
      };
    },
  },
});
