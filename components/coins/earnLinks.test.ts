import { UPLOAD_RESOURCE_HREF } from "./earnLinks";
import { STUDY_KINDS } from "@/components/user/dashboard/study/studyKinds";

describe("UPLOAD_RESOURCE_HREF", () => {
  it("does not send a student back to the coins page", () => {
    expect(UPLOAD_RESOURCE_HREF).not.toBe("/user/dashboard/coins");
  });
  it("is a dashboard page where uploading is possible", () => {
    expect(Object.values(STUDY_KINDS).map((k) => k.route)).toContain(UPLOAD_RESOURCE_HREF);
  });
});
