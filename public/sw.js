self.addEventListener("push", (event) => {
  event.waitUntil(
    self.registration.showNotification("HabitFlow", {
      body: "Time to check in on your habits and progress.",
      tag: "flow-" + event.data?.json()?.slot,
    }),
  );
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      return windows.length ? windows[0].focus() : self.clients.openWindow("/");
    })(),
  );
});
