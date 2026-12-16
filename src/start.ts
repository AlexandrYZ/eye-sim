if (new URLSearchParams(location.search).has("lab")) {
  void import("./main.ts");
} else {
  void import("./preview/index.ts");
}
