import { DoStatement, OmpLoopConstruct } from "@specs-feup/metafor/api/Joinpoints.js";
import DependencyAnalysis from "./DependencyAnalysis.js";
import ISLCaller from "./ISLCaller.js";
import ISLLoopBuilder from "./ISLLoopBuilder.js";

interface ISLAnalysisResult {
    error?: string;
    detailed_dependencies: ConstructorParameters<typeof DependencyAnalysis>[1];
}

export default class Parallelise {
    public static async doLoop(loopJp: DoStatement): Promise<OmpLoopConstruct[]> {
        const pragmaJp = await this.analyseLoop(loopJp);
        if (pragmaJp) return [pragmaJp];

        const parallelizedLoops: OmpLoopConstruct[] = [];
        for (const child of loopJp.body.children) {
            if (child instanceof DoStatement) {
                parallelizedLoops.push(...await this.doLoop(child));
            }
        }

        return parallelizedLoops;
    }

    private static async analyseLoop(loopJp: DoStatement): Promise<OmpLoopConstruct | undefined> {
        const loopBuilder = new ISLLoopBuilder(loopJp);
        loopBuilder.buildStatements();

        const result = await ISLCaller.spawnPython(loopBuilder.toJSON()) as ISLAnalysisResult;
        if (result && result.error) {
            console.error(`[ISL-BRIDGE-FAILURE]: ${result.error}`);
            return undefined;
        }

        const analysis = new DependencyAnalysis(
            loopJp,
            result.detailed_dependencies,
            loopBuilder.getScalars(),
            loopBuilder.getPrivates(),
            loopBuilder.getStatements(),
        );

        return analysis.wrapOpenMP();
    }
}
