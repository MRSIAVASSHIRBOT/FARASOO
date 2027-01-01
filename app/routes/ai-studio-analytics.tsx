import type {Route} from "./+types/ai-studio-analytics";
import {createSocialMetadata} from "../lib/seo";
import {AiStudioWorkspacePage} from "./ai-studio-workspaces";
const pageTitle="FARASOO AS8 | تحلیل‌گر استفاده";
const description="تحلیل مصرف، عملکرد و زمان پاسخ مدل‌ها.";
export const meta:Route.MetaFunction=({location})=>[{title:pageTitle},{name:"description",content:description},{name:"robots",content:"noindex,follow"},...createSocialMetadata(pageTitle,description,location.pathname)];
export default function AiStudioAnalytics(){return <AiStudioWorkspacePage mode="analytics"/>;}
