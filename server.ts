const isCompiledJs = import.meta.url.endsWith(".js");
const modulePath = isCompiledJs ? "./api/index.js" : "./api/index.ts";
const { default: app } = (await import(modulePath)) as {
  default: import("express").Express;
};

const PORT = 3000;
const HOST = "0.0.0.0";

if (!process.env.VERCEL) {
  app.listen(PORT, HOST, () => {
    console.log(
      `STI Faculty Consultation server running at http://${HOST}:${PORT}`
    );
  });
}

export default app;
