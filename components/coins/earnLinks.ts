/**
 * Where "Upload a study resource" sends a student. Uploading happens from the
 * Study Notes page (its Upload button opens the upload dialog), so this must
 * never point back at the wallet the student is already on.
 */
export const UPLOAD_RESOURCE_HREF = "/user/dashboard/study-notes";
