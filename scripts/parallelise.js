import Query from "@specs-feup/lara/api/weaver/Query.js";
import { CompilerDirective, DoStatement } from "@specs-feup/metafor/api/Joinpoints.js";
import { Parallelise, PostProcessing } from "@specs-feup/metafor-autopar";

for (const scop of Query.search(CompilerDirective, { directiveString: "scop" })) {
    const parallelizedLoops = [];
    let curr = scop;

    while (curr.rightJp) {
        const next = curr.rightJp;
        if (next instanceof CompilerDirective && next.directiveString === "end scop") {
            break;
        }

        if (next instanceof DoStatement) {
            parallelizedLoops.push(...await Parallelise.doLoop(next));
        }

        curr = next;
    }

    PostProcessing.mergeParallelRegions(parallelizedLoops);
}
