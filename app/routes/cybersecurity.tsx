import type { Route } from "./+types/cybersecurity";
import { EngineeringTopicPage } from "../components/engineering-topic-page";
import { getEngineeringTopic } from "../lib/engineering-topics";
import { createSocialMetadata } from "../lib/seo";

const topic = getEngineeringTopic("cybersecurity");
if (!topic) throw new Error("Engineering topic is not configured.");

export const meta: Route.MetaFunction = ({ location }) => [
  { title: "امنیت دفاعی | فراسو" },
  { name: "description", content: topic.description },
  ...createSocialMetadata("امنیت دفاعی | فراسو", topic.description, location.pathname),
];

export default function TopicRoute() {
  return <EngineeringTopicPage topic={topic} />;
}
