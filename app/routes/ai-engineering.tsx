import type { Route } from "./+types/ai-engineering";
import { EngineeringTopicPage } from "../components/engineering-topic-page";
import { engineeringTopics } from "../lib/engineering-topics";
import { createSocialMetadata } from "../lib/seo";

const topic = engineeringTopics["ai-engineering"];

export const meta: Route.MetaFunction = ({ location }) => [
  { title: "مهندسی هوش مصنوعی | فراسو" },
  { name: "description", content: topic.description },
  ...createSocialMetadata("مهندسی هوش مصنوعی | فراسو", topic.description, location.pathname),
];

export const links: Route.LinksFunction = () => [
  { rel: "stylesheet", href: "/page-content.css" },
];

export default function TopicRoute() {
  return <EngineeringTopicPage topic={topic} />;
}
