export default {
  name: 'post',
  title: 'Blog Post',
  type: 'document',
  fields: [
    {
      name: 'title',
      title: 'Title',
      type: 'string',
      validation: (Rule) => Rule.required(),
    },
    {
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      options: {
        source: 'title',
        maxLength: 96,
      },
      validation: (Rule) => Rule.required(),
    },
    {
      name: 'author',
      title: 'Author',
      type: 'string',
    },
    {
      name: 'category',
      title: 'Category',
      type: 'string',
    },
    {
      name: 'publishedAt',
      title: 'Published At',
      type: 'datetime',
      initialValue: () => new Date().toISOString(),
    },
    {
      name: 'excerpt',
      title: 'Excerpt',
      description: 'Short summary shown on the blog listing page.',
      type: 'text',
      rows: 3,
    },
    {
      name: 'mainImage',
      title: 'Main Image',
      type: 'image',
      options: {
        hotspot: true,
      },
      fields: [
        {
          name: 'alt',
          title: 'Alt text',
          type: 'string',
        },
      ],
    },
    {
      name: 'body',
      title: 'Body',
      type: 'array',
      of: [
        {
          type: 'block',
        },
        {
          type: 'image',
          options: { hotspot: true },
          fields: [
            {
              name: 'alt',
              title: 'Alt text',
              type: 'string',
            },
          ],
        },
      ],
    },
    {
      name: 'seo',
      title: 'SEO',
      description: 'Search engine settings for this post.',
      type: 'object',
      fields: [
        {
          name: 'metaTitle',
          title: 'Meta Title',
          description: 'Shown in Google results and the browser tab. Falls back to the post title if empty.',
          type: 'string',
        },
        {
          name: 'metaDescription',
          title: 'Meta Description',
          description: 'Shown under the title in Google results. Falls back to the excerpt if empty.',
          type: 'text',
          rows: 3,
        },
        {
          name: 'focusKeyword',
          title: 'Focus Keyword',
          description: 'The main search phrase this post targets, e.g. "luxury villas in Maheshwaram".',
          type: 'string',
        },
      ],
    },
  ],
  preview: {
    select: {
      title: 'title',
      subtitle: 'category',
      media: 'mainImage',
    },
  },
}
