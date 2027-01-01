import type {Route} from "./+types/ai-studio-arena";
import {createSocialMetadata} from "../lib/seo";
import {AiStudioWorkspacePage} from "./ai-studio-workspaces";
const pageTitle="FARASOO AS4 | میدان مقایسهٔ مدل‌ها";
const description="مقایسهٔ موازی خروجی مدل‌های متصل‌شده.";
export const meta:Route.MetaFunction=({location})=>[{title:pageTitle},{name:"description",content:description},{name:"robots",content:"noindex,follow"},...createSocialMetadata(pageTitle,description,location.pathname)];
export default function AiStudioArena(){return <AiStudioWorkspacePage mode="arena"/>;}
