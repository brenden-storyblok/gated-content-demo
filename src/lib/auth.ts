/**
 * Authentication and authorization utilities for access control.
 * Provides role-based access control using JWT tokens and Storyblok editor detection.
 * @module lib/auth
 */

import { headers } from "next/headers";
import { forbidden } from "next/navigation";
import * as jose from "jose";
import { BridgeSearchParams } from "@/BridgeSearchParams";

/** Allowed user groups for role-based access control */
type Group =
  | "brandAbc"
  | "retail"
  | "ambassadors"
  | "premium"
  | "allAuthenticated";

/** JWT payload with custom groups claim */
interface AuthPayload extends jose.JWTPayload {
  groups?: Group[];
}

/**
 * Validates that the current user has at least one of the required groups to access a path.
 * If the request is from the Storyblok editor preview, access is automatically granted.
 * If no groups are required, the path is treated as public and access is allowed.
 *
 * @param requiredGroups - Array of group names that are allowed to access the resource
 * @param bridgeSearchParams - Search parameters from the request, used to detect Storyblok editor requests
 * @throws Calls `forbidden()` from next/navigation if the user lacks required authorization
 */
export async function requireGroupsForPath(
  requiredGroups: Group[],
) {
 
  console.log("Verifying groups:", requiredGroups);
  if (!requiredGroups || requiredGroups.length === 0) {
    console.log("No groups are required, assuming public and allowing access");
    // If no groups are required, assume public and allow access
    return;
  }
  const h = await headers();

  const groups = h.get('x-user-groups')?.split(',') ?? [];
  const authenticated = h.get('x-user-authenticated') === 'true';
  const isEditorRequest = h.get('x-storyblok-editor') === 'true';

  if (isEditorRequest) {
    console.log("In preview editor, allowing access");
    return;
  }
  if (!authenticated) {
    console.error("User is not authenticated, denying access");
    forbidden();
  }

  const ok = requiredGroups.some((group) => groups.includes(group));
  if (!ok) {
    console.error("User does not have the required groups");
    forbidden();
  }

  return

}

/**
 * Extracts user groups from a JWT token by verifying and decoding it.
 *
 * @param token - The JWT token string (without the "Bearer " prefix)
 * @returns A promise resolving to an array of groups the user belongs to
 *
 * @remarks
 * This function uses HS256 algorithm for token verification.
 * The JWT_SECRET environment variable must be set for verification to succeed.
 */
export async function extractGroupsFromToken(token: string): Promise<Group[]> {

  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET as string);
    const { payload } = await jose.jwtVerify(token, secret, {
      algorithms: ["HS256"],
    });
    return (payload as AuthPayload).groups ?? [];
  } catch (error) {
    console.warn("Invalid token, unable to extract roles", error);
    throw new Error("Invalid token, unable to extract roles");
  }
}

/**
 * Computes SHA-1 hash of a string and returns it as a hex string.
 * Uses the Web Crypto API for Edge Runtime compatibility.
 */
async function sha1Hex(input: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const hashBuffer = await crypto.subtle.digest("SHA-1", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * Determines if the current request originates from the Storyblok visual editor.
 * Validates the request by checking the Storyblok token parameters and verifying
 * the SHA1 hash signature.
 *
 * @param searchParams - The bridge search parameters containing Storyblok token data
 * @returns `true` if the request is a valid Storyblok editor request, `false` otherwise
 *
 * @remarks
 * Storyblok sends three token parameters: space_id, timestamp, and token.
 * These are only present when `version` is set to 'draft'.
 * The timestamp must be no older than 90 minutes (5400 seconds) to be valid.
 * Requires `STORYBLOK_DELIVERY_API_TOKEN` environment variable to be set.
 */
export async function isStoryblokEditorRequest(searchParams: BridgeSearchParams): Promise<boolean> {
  // Storyblok sends _storyblok_tk[space_id], _storyblok_tk[timestamp], _storyblok_tk[token]
  // These properties only exist when version is 'draft'

  if (searchParams.version !== "draft") {
    console.warn("Invalid version, not in storyblok editor");
    return false;
  }

  const spaceId = searchParams["_storyblok_tk[space_id]"];
  const timestampRaw = searchParams["_storyblok_tk[timestamp]"];
  const token = searchParams["_storyblok_tk[token]"];

  if (!spaceId || !timestampRaw || !token) {
    console.warn(
      "Missing spaceId, timestamp or token, not in storyblok editor"
    );
    return false;
  }

  const previewToken = process.env.STORYBLOK_DELIVERY_API_TOKEN;
  if (!previewToken) {
    console.warn("Missing preview token, not in storyblok editor");
    return false;
  }

  const timestamp = Number(timestampRaw);
  if (!Number.isFinite(timestamp)) {
    console.warn("Invalid timestamp");
    return false;
  }

  // Storyblok recommends checking timestamp freshness
  // Check that the timestamp is not older than 90 minutes (5400 seconds)
  const now = Math.floor(Date.now() / 1000);
  if (now - timestamp > 5400) {
    console.warn("Timestamp is too old");
    return false;
  }

  const validationString = `${spaceId}:${previewToken}:${timestampRaw}`;
  const expected = await sha1Hex(validationString);

  return token === expected;
}
