import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

crons.interval("remove games older than a day", { hours: 6 }, internal.games.removeOld);

export default crons;
