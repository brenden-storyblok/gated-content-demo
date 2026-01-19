'use server'
import { RequireGroupAccessContent } from "@/content/content-model";
import { headers } from "next/headers";
import Content from "./Content";

export type RequireGroupAccessProps = {
    blok: RequireGroupAccessContent;
}



const RequireGroupAccess = async ({blok}: RequireGroupAccessProps) => {
    const { groups, content } = blok;
    const h = await headers();
    const isEditorRequest = h.get('x-storyblok-editor') === 'true';
    const userGroups = h.get('x-user-groups')?.split(',') ?? [];
    const ok = isEditorRequest || groups.length === 0 || groups.some((group) => userGroups.includes(group));
    if (!ok) {
        return null;
    }
  return (
    <>
      {content.map((contentBlock, index) => (
        <Content
          blok={contentBlock}
          key={`${contentBlock._uid}-${index}`}
        />
      ))}
    </>
  );
};

export default RequireGroupAccess;