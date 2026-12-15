import app from "./api/index.ts";

const PORT = 3000;
const HOST = "0.0.0.0";

app.listen(PORT, HOST, () => {
  console.log(`STI Faculty Consultation server running at http://${HOST}:${PORT}`);
});

export default app;
