const params = new URLSearchParams(location.search);
if (params.has("lab")) {
  void import("./main.ts");
} else if (params.has("play")) {
  void import("./play/index.ts");
} else {
  void import("./preview/index.ts");
}
