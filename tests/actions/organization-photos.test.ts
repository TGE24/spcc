import { beforeEach, describe, expect, it, vi } from "vitest";
import { addOrganization, deleteOrganization, removeOrganizationPhoto, setOrganizationPhoto } from "@/app/admin/organizations/actions";
import { supabase } from "../helpers/supabase";
import { errorParam, form, imageFile, redirectTarget } from "../helpers/next";

vi.mock("@/lib/storage", () => ({
  uploadImage: vi.fn(async () => ({ ok: true, url: "https://cdn/organizations/new.jpg" })),
  deleteImageByUrl: vi.fn(async () => {}),
}));
const { uploadImage, deleteImageByUrl } = await import("@/lib/storage");

beforeEach(() => {
  vi.mocked(uploadImage).mockClear();
  vi.mocked(deleteImageByUrl).mockClear();
});

describe("addOrganization with a photo", () => {
  it("uploads the photo into the organizations folder and saves its URL", async () => {
    const db = supabase();
    await addOrganization(form({ name: "Choir", image: imageFile() }));
    expect(uploadImage).toHaveBeenCalledWith(expect.any(File), "organizations");
    expect(db.callsTo("organizations", "insert")[0].payload).toMatchObject({ name: "Choir", image_url: "https://cdn/organizations/new.jpg" });
  });

  it("reports a rejected photo without saving", async () => {
    vi.mocked(uploadImage).mockResolvedValueOnce({ ok: false, error: "That image is too large — please keep it under 5MB." });
    const db = supabase();
    const url = await redirectTarget(addOrganization(form({ name: "Choir", image: imageFile() })));
    expect(errorParam(url)).toBe("That image is too large — please keep it under 5MB.");
    expect(db.callsTo("organizations")).toHaveLength(0);
  });

  it("removes the photo if the group fails to save", async () => {
    supabase().respond("organizations", "insert", { error: { message: "rls" } });
    const url = await redirectTarget(addOrganization(form({ name: "Choir", image: imageFile() })));
    expect(deleteImageByUrl).toHaveBeenCalledWith("https://cdn/organizations/new.jpg");
    expect(errorParam(url)).toBe("Saving the group failed: rls");
  });
});

describe("setOrganizationPhoto", () => {
  it("replaces the photo, removing the old file only after saving", async () => {
    const db = supabase().respond("organizations", "select", { data: { image_url: "https://cdn/old.jpg" } });
    await setOrganizationPhoto("org-1", form({ image: imageFile() }));
    const [update] = db.callsTo("organizations", "update");
    expect(update.payload).toEqual({ image_url: "https://cdn/organizations/new.jpg" });
    expect(update.filters).toContainEqual(["eq", ["id", "org-1"]]);
    expect(deleteImageByUrl).toHaveBeenCalledWith("https://cdn/old.jpg");
  });

  it("adds a first photo without deleting anything", async () => {
    supabase().respond("organizations", "select", { data: { image_url: null } });
    await setOrganizationPhoto("org-1", form({ image: imageFile() }));
    expect(deleteImageByUrl).not.toHaveBeenCalled();
  });

  it("asks for a photo when none was chosen", async () => {
    const url = await redirectTarget(setOrganizationPhoto("org-1", form({})));
    expect(errorParam(url)).toBe("Choose a photo to upload.");
    expect(uploadImage).not.toHaveBeenCalled();
  });

  it("reports a group that no longer exists", async () => {
    const url = await redirectTarget(setOrganizationPhoto("gone", form({ image: imageFile() })));
    expect(errorParam(url)).toBe("That group no longer exists.");
  });

  it("keeps the old photo and removes the new one if saving fails", async () => {
    supabase()
      .respond("organizations", "select", { data: { image_url: "https://cdn/old.jpg" } })
      .respond("organizations", "update", { error: { message: "boom" } });
    const url = await redirectTarget(setOrganizationPhoto("org-1", form({ image: imageFile() })));
    expect(deleteImageByUrl).toHaveBeenCalledWith("https://cdn/organizations/new.jpg");
    expect(deleteImageByUrl).not.toHaveBeenCalledWith("https://cdn/old.jpg");
    expect(errorParam(url)).toBe("Saving the photo failed: boom");
  });
});

describe("removeOrganizationPhoto and deleteOrganization", () => {
  it("clears the photo and deletes its file", async () => {
    const db = supabase().respond("organizations", "select", { data: { image_url: "https://cdn/old.jpg" } });
    await removeOrganizationPhoto("org-1");
    expect(db.callsTo("organizations", "update")[0].payload).toEqual({ image_url: null });
    expect(deleteImageByUrl).toHaveBeenCalledWith("https://cdn/old.jpg");
  });

  it("deleting a group removes its photo too", async () => {
    supabase().respond("organizations", "delete", { data: { image_url: "https://cdn/x.jpg" } });
    await deleteOrganization("org-1");
    expect(deleteImageByUrl).toHaveBeenCalledWith("https://cdn/x.jpg");
  });
});
