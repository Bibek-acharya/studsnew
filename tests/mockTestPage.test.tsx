import MockTestDetailPage from "@/app/study-resources/mock-test/[id]/page";
import { mockTestsApi } from "@/services/mockTestsApi";

jest.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));
jest.mock("@/components/studyResources/mockTests/MockTestRunner", () => () => null);
jest.mock("@/services/mockTestsApi", () => ({
  mockTestsApi: { getMockTest: jest.fn() },
}));

const open = (status: number) => {
  (mockTestsApi.getMockTest as jest.Mock).mockRejectedValue(
    Object.assign(new Error("refused"), { status }),
  );
  return MockTestDetailPage({ params: Promise.resolve({ id: "3" }) });
};

test("a gated paper is left to the signed-in client, not a 404", async () => {
  await expect(open(401)).resolves.toHaveProperty("props.initialTest", null);
});

test("a missing paper is still a 404", async () => {
  await expect(open(404)).rejects.toThrow("NOT_FOUND");
});
