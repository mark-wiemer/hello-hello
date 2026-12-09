import { MemoryTaskRepository } from "../src/repository";
import { describeTaskRepository } from "./repository-contract";

describeTaskRepository("memory", async () => new MemoryTaskRepository());
