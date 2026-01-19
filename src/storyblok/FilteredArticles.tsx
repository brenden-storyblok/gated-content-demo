"use server";
import { getStoryblokApi } from "@/lib/storyblok";
import { headers } from "next/headers";
import { Story } from "@/delivery-api";
import { ISbStoriesParams, storyblokEditable } from "@storyblok/react/rsc";
import { FilteredArticlesContent } from "@/content/content-model";

export type FilteredArticlesProps = {
  blok: FilteredArticlesContent;
};

const FilteredArticles = async ({ blok }: FilteredArticlesProps) => {
  const h = await headers();
  const isEditorRequest = h.get("x-storyblok-editor") === "true";
  const groups = h.get("x-user-groups") ?? "";

  const filterQuery = {
    requiredGroups: {
      in: groups,
    },
  };
  const requestParams: ISbStoriesParams = {
    version: "draft",
    content_type: "article",
  };
  if (!isEditorRequest) {
    requestParams.filter_query = filterQuery;
  }

  const client = getStoryblokApi();
  const { data } = await client.get("cdn/stories", requestParams);

  if (data.stories.length === 0) {
    return (
      <div
        className="flex flex-col items-center self-stretch bg-sky-100 px-5 py-12 sm:px-20 sm:py-16"
        {...storyblokEditable(blok)}
      >
        <h2 className="text-center text-3xl font-extrabold leading-[38px] tracking-[-0.3px] text-[#1F1F1F] sm:text-[48px] sm:leading-[56px] sm:tracking-[-0.5px]">
          Articles for you
        </h2>
        <div className="w-full max-w-2xl rounded-[12px] border border-neutral-200 bg-white px-6 py-8 text-center text-stone-900 shadow-sm mt-4">
          No articles found
        </div>
      </div>
    );
  }
  return (
    <div
      className="flex flex-col items-center self-stretch gap-8 bg-sky-100 px-5 py-12 sm:gap-10 sm:px-20 sm:py-16"
      {...storyblokEditable(blok)}
    >
      <h2 className="text-center text-3xl font-extrabold leading-[38px] tracking-[-0.3px] text-[#1F1F1F] sm:text-[48px] sm:leading-[56px] sm:tracking-[-0.5px]">
        Articles for you
      </h2>
      <ul className="grid w-full max-w-5xl grid-cols-1 gap-4 md:grid-cols-2">
        {data.stories.map((story: Story) => (
          <li key={story.slug} className="list-none">
            <a
              className="group block rounded-[12px] border border-neutral-200 bg-white p-6 text-stone-900 shadow-sm transition hover:-translate-y-0.5 hover:border-neutral-300 hover:text-blue-700 hover:shadow-md"
              href={`/articles/${story.slug}`}
            >
              <span className="text-lg font-semibold leading-7">
                {story.name}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default FilteredArticles;
