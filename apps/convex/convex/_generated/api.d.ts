/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as admins from "../admins.js";
import type * as attempts from "../attempts.js";
import type * as auth from "../auth.js";
import type * as guestProgress from "../guestProgress.js";
import type * as health from "../health.js";
import type * as http from "../http.js";
import type * as learningPaths from "../learningPaths.js";
import type * as lessonAttempts from "../lessonAttempts.js";
import type * as lessons from "../lessons.js";
import type * as levels from "../levels.js";
import type * as lib_admin from "../lib/admin.js";
import type * as lib_lessonAttempts from "../lib/lessonAttempts.js";
import type * as lib_levels from "../lib/levels.js";
import type * as lib_passwordPolicy from "../lib/passwordPolicy.js";
import type * as lib_starterContentSeed from "../lib/starterContentSeed.js";
import type * as lib_student from "../lib/student.js";
import type * as lib_studentProgress from "../lib/studentProgress.js";
import type * as lib_unfinishedContent from "../lib/unfinishedContent.js";
import type * as media from "../media.js";
import type * as mobileContent from "../mobileContent.js";
import type * as mobileStore from "../mobileStore.js";
import type * as progress from "../progress.js";
import type * as progressPaths from "../progressPaths.js";
import type * as puzzleSets from "../puzzleSets.js";
import type * as puzzles from "../puzzles.js";
import type * as shopItems from "../shopItems.js";
import type * as students from "../students.js";
import type * as topics from "../topics.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  admins: typeof admins;
  attempts: typeof attempts;
  auth: typeof auth;
  guestProgress: typeof guestProgress;
  health: typeof health;
  http: typeof http;
  learningPaths: typeof learningPaths;
  lessonAttempts: typeof lessonAttempts;
  lessons: typeof lessons;
  levels: typeof levels;
  "lib/admin": typeof lib_admin;
  "lib/lessonAttempts": typeof lib_lessonAttempts;
  "lib/levels": typeof lib_levels;
  "lib/passwordPolicy": typeof lib_passwordPolicy;
  "lib/starterContentSeed": typeof lib_starterContentSeed;
  "lib/student": typeof lib_student;
  "lib/studentProgress": typeof lib_studentProgress;
  "lib/unfinishedContent": typeof lib_unfinishedContent;
  media: typeof media;
  mobileContent: typeof mobileContent;
  mobileStore: typeof mobileStore;
  progress: typeof progress;
  progressPaths: typeof progressPaths;
  puzzleSets: typeof puzzleSets;
  puzzles: typeof puzzles;
  shopItems: typeof shopItems;
  students: typeof students;
  topics: typeof topics;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
