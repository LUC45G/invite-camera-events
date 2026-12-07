import { registerHooks } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import ts from "typescript";

export const state = { db: null, admin: true, queries: [], cloudCalls: [], cloudResult: null, resourceError: null, serverScore: null, broadcasts: [],
  installation: { CLOUDINARY_CLOUD_NAME: 'test', EVENT_SLUG: 'nuestra-boda', DEPLOYMENT_ID: 'local', EVENT_HOSTNAME: 'localhost' } };
globalThis.__setupTest = state;
const root = new URL("../../", import.meta.url);
const moduleUrl = (source) => `data:text/javascript,${encodeURIComponent(source)}`;
const mocks = {
  "@/lib/db": moduleUrl(`
    const query = async (text, values = []) => {
      const state = globalThis.__setupTest;
      state.queries.push({text, values});
      return (await state.db.query(text, values)).rows;
    };
    const statement = (text, values) => ({text, values, then(resolve, reject) { return query(text, values).then(resolve, reject); }});
    export const sql = (strings, ...values) => statement(strings.reduce((text, part, i) => text + (i ? "$" + i : "") + part, ""), values);
    sql.unsafe = (text, values = []) => statement(text, values);
    sql.json = (value) => JSON.stringify(value);
    sql.begin = (callback) => globalThis.__setupTest.db.transaction(async (tx) => {
      const transactionSql = (strings, ...values) => {
        const text = strings.reduce((text, part, i) => text + (i ? "$" + i : "") + part, "");
        return { then(resolve, reject) {
          globalThis.__setupTest.queries.push({text, values});
          return tx.query(text, values).then(result => result.rows).then(resolve, reject);
        } };
      };
      const results = [];
      for (const statement of callback(transactionSql)) results.push(await statement);
      return results;
    });
  `),
  "@/lib/admin-auth": moduleUrl("export const isAdmin = async () => globalThis.__setupTest.admin;"),
  "@/lib/cloudinary": moduleUrl(`
    import { Writable } from 'node:stream';
    export const verifyUploadedImage = async () => {
      if (globalThis.__setupTest.resourceError) throw globalThis.__setupTest.resourceError;
      return {width: 1920, height: 1440, sizeKb: 123, mime: 'image/jpeg', version: 1};
    };
    export const classifyUploadedImage = async () => globalThis.__setupTest.serverScore;
    export const signUpload = () => ({timestamp: 123, signature: "test", apiKey: "test"});
    export const thumbnailUrl = (id) => "https://test.invalid/w_480/" + id;
    export const cloudinary = { uploader: { upload_stream(options, callback) {
      const state = globalThis.__setupTest;
      state.uploadCalls ??= [];
      state.uploadCalls.push(options);
      return new Writable({ write(chunk, encoding, done) { done(); }, final(done) {
        if (state.uploadError) callback(state.uploadError);
        else callback(null, {public_id: options.folder + '/' + options.public_id});
        done();
      } });
    } }, api: { delete_resources: async (ids) => {
    const state = globalThis.__setupTest; state.cloudCalls.push(ids);
    if (state.cloudResult instanceof Error) throw state.cloudResult;
    return state.cloudResult ?? {deleted: Object.fromEntries(ids.map(id => [id, "deleted"]))};
  } } };`),
  "@/lib/env": moduleUrl("export const env = globalThis.__setupTest.installation;"),
  "@/lib/sse": moduleUrl("export const broadcastPhotoAdded = (photo) => {globalThis.__setupTest.broadcasts.push(photo);}; export const broadcastSlideshow = () => {}; export const broadcastPhotosChanged = () => {};"),
  "next/server": moduleUrl("export const NextResponse = Response;"),
  "next/navigation": moduleUrl("export const useRouter = () => ({replace() {}, refresh() {}}); export const notFound = () => { throw new Error('TEST_NOT_FOUND'); };"),
};
registerHooks({ resolve(specifier, context, nextResolve) {
  if (mocks[specifier]) return { url: mocks[specifier], shortCircuit: true };
  if (specifier === "next/image" || specifier === "next/link") return nextResolve(`${specifier}.js`, context);
  if (specifier.startsWith("@/")) {
    const file = new URL(specifier.slice(2) + ".ts", root);
    return {url: existsSync(fileURLToPath(file)) ? file.href : new URL(specifier.slice(2) + ".tsx", root).href, shortCircuit: true};
  }
  if (specifier.startsWith(".") && context.parentURL?.endsWith(".ts")) {
    const candidate = new URL(specifier + ".ts", context.parentURL);
    if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
  }
  return nextResolve(specifier, context);
}, load(url, context, nextLoad) {
  if (url.endsWith(".tsx")) return {format: "module", shortCircuit: true, source: ts.transpileModule(readFileSync(fileURLToPath(url), "utf8"), {
    compilerOptions: {module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX},
  }).outputText};
  return nextLoad(url, context);
} });

export const request = (body) => new Request("http://local/api", {
  method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(body),
});
