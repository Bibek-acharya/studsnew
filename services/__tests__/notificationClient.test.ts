import { apiRequest } from "../api";
import { notificationClient } from "../notificationClient";

jest.mock("../api", () => ({ apiRequest: jest.fn() }));
const mocked = apiRequest as jest.Mock;
beforeEach(() => mocked.mockReset());

describe("notificationClient", () => {
  test("markUnread PUTs /:id/unread", async () => {
    mocked.mockResolvedValue({ message: "marked unread" });
    await notificationClient.markUnread(5);
    expect(mocked).toHaveBeenCalledWith("/api/v1/notifications/5/unread", { method: "PUT" });
  });

  test("markUnread forwards auth overrides", async () => {
    mocked.mockResolvedValue({});
    await notificationClient.markUnread(5, { authToken: "t" });
    expect(mocked).toHaveBeenCalledWith("/api/v1/notifications/5/unread", {
      method: "PUT",
      authToken: "t",
    });
  });

  test("clearAll DELETEs the collection and returns the body", async () => {
    mocked.mockResolvedValue({ data: { updated: 3 }, message: "ok" });
    const res = await notificationClient.clearAll();
    expect(mocked).toHaveBeenCalledWith("/api/v1/notifications", { method: "DELETE" });
    expect(res.data.updated).toBe(3);
  });
});
