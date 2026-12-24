import type { Route } from "./+types/lab";
import { EngineeringTopicPage } from "../components/engineering-topic-page";
import { engineeringTopics } from "../lib/engineering-topics";
import { createSocialMetadata } from "../lib/seo";

const topic = engineeringTopics["lab"];

export const meta: Route.MetaFunction = ({ location }) => [
  { title: "آزمایشگاه فنی | فراسو" },
  { name: "description", content: topic.description },
  ...createSocialMetadata("آزمایشگاه فنی | فراسو", topic.description, location.pathname),
];

export default function TopicRoute() {
  return <EngineeringTopicPage topic={topic} />;
}
