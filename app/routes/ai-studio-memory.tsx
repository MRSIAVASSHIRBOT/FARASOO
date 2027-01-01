import type {Route} from "./+types/ai-studio-memory";
import {createSocialMetadata} from "../lib/seo";
import {AiStudioWorkspacePage} from "./ai-studio-workspaces";
const pageTitle="FARASOO AS2 | حافظهٔ ابری";
const description="حافظهٔ خصوصی و همگام‌شدهٔ FARASOO AI Studio.";
export const meta:Route.MetaFunction=({location})=>[{title:pageTitle},{name:"description",content:description},{name:"robots",content:"noindex,follow"},...createSocialMetadata(pageTitle,description,location.pathname)];
export default function AiStudioMemory(){return <AiStudioWorkspacePage mode="memory"/>;}
