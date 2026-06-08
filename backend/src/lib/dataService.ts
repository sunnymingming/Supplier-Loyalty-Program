import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DATA_PATH = path.join(__dirname, "../../data.json");

export const getData = () => {
  const raw = fs.readFileSync(DATA_PATH, "utf-8");
  return JSON.parse(raw);
};

export const writeData = (data: unknown) => {
  fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2));
};
