import type { Route } from "./+types/software-engineering";
import { EngineeringTopicPage } from "../components/engineering-topic-page";
import { engineeringTopics } from "../lib/engineering-topics";
import { createSocialMetadata } from "../lib/seo";

const topic = engineeringTopics["software-engineering"];

export const meta: Route.MetaFunction = ({ location }) => [
  { title: "مهندسی نرم‌افزار | فراسو" },
  { name: "description", content: topic.description },
  ...createSocialMetadata("مهندسی نرم‌افزار | فراسو", topic.description, location.pathname),
];

export const links: Route.LinksFunction = () => [
  { rel: "stylesheet", href: "/page-content.css" },
];

export default function TopicRoute() {
  return <EngineeringTopicPage topic={topic} />;
}
