import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

crons.interval("remove rooms older than a day", { hours: 6 }, internal.rooms.removeOld);

export default crons;
