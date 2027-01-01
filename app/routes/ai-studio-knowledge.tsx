import type {Route} from "./+types/ai-studio-knowledge";
import {createSocialMetadata} from "../lib/seo";
import {AiStudioWorkspacePage} from "./ai-studio-workspaces";
const pageTitle="FARASOO AS6 | کتابخانهٔ دانش";
const description="کتابخانهٔ خصوصی متون مرجع و زمینهٔ بازیابی‌شده.";
export const meta:Route.MetaFunction=({location})=>[{title:pageTitle},{name:"description",content:description},{name:"robots",content:"noindex,follow"},...createSocialMetadata(pageTitle,description,location.pathname)];
export default function AiStudioKnowledge(){return <AiStudioWorkspacePage mode="knowledge"/>;}
