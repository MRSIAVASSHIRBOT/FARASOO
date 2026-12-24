import type { Route } from "./+types/cybersecurity";
import { EngineeringTopicPage } from "../components/engineering-topic-page";
import { engineeringTopics } from "../lib/engineering-topics";
import { createSocialMetadata } from "../lib/seo";

const topic = engineeringTopics["cybersecurity"];

export const meta: Route.MetaFunction = ({ location }) => [
  { title: "امنیت دفاعی | فراسو" },
  { name: "description", content: topic.description },
  ...createSocialMetadata("امنیت دفاعی | فراسو", topic.description, location.pathname),
];

export const links: Route.LinksFunction = () => [
  { rel: "stylesheet", href: "/page-content.css" },
];

export default function TopicRoute() {
  return <EngineeringTopicPage topic={topic} />;
}
