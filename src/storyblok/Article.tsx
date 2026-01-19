import type { ArticleContent } from "../content";
import NextImage from "next/image";
import RichTextView from "../components/RichText";
import AppBar from "@/components/AppBar";
import Footer from "@/components/Footer";

export type ArticleProps = {
  blok: ArticleContent;
};
const Article = ({ blok }: ArticleProps) => {
  return (
    <>
      <AppBar />

      <article className="max-w-3xl mx-auto space-y-8 py-10">
        <h1 className="text-4xl font-bold mx-auto text-center">{blok.title}</h1>

        {blok.image ? (
          <div className={`relative flex-1 overflow-hidden md:min-h-[650px]`}>
            <NextImage
              src={`${blok.image?.filename}/m/`}
              alt={blok.image?.alt ?? ""}
              width={1200}
              height={650}
              className={`absolute h-full w-full object-cover`}
            />
          </div>
        ) : null}
        <p className="text-lg italic mx-auto text-center">{blok.teaser}</p>
        {blok.content && (
          <div className="prose text-justify">
            <RichTextView doc={blok.content} />
          </div>
        )}
      </article>
      <Footer />
    </>
  );
};

export default Article;
