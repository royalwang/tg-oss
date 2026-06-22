import type { CommandDefinition, SequenceData } from "../core/types";

type DownloadCommandLegacyProps = {
  exportSequenceToFile?: (
    format: string,
    options?: Record<string, unknown>
  ) => void;
  getAcceptedInsertChars?: unknown;
  sequenceData?: SequenceData & {
    proteinSequence?: string;
    proteinSize?: number;
  };
};

function getDownloadLegacyProps(ctx: Parameters<CommandDefinition["run"]>[0]) {
  return (ctx.legacy?.props ?? {}) as DownloadCommandLegacyProps;
}

export const downloadCommandDefinitions: CommandDefinition[] = [
  {
    id: "download.genbankLike",
    label: "Download Genbank or GenPept File",
    run: ctx => {
      const props = getDownloadLegacyProps(ctx);
      const isProtein = Boolean(props.sequenceData?.isProtein);
      props.exportSequenceToFile?.(isProtein ? "genpept" : "genbank");
    }
  },
  {
        id: "download.dnaFasta",
    label: "Download DNA FASTA File",
    isVisible: ctx => {
      const props = getDownloadLegacyProps(ctx);
      return Boolean(props.sequenceData?.sequence);
    },
    run: ctx => {
      const props = getDownloadLegacyProps(ctx);
      props.exportSequenceToFile?.("fasta", {
        sequence: props.sequenceData?.sequence,
        size: props.sequenceData?.["size"]
      });
    }
  },
  {
    id: "download.proteinFasta",
    label: "Download AA FASTA File",
    isVisible: ctx => {
      const props = getDownloadLegacyProps(ctx);
      return Boolean(props.sequenceData?.proteinSequence);
    },
    run: ctx => {
      const props = getDownloadLegacyProps(ctx);
      props.exportSequenceToFile?.("fasta", {
        sequence: props.sequenceData?.proteinSequence,
        size: props.sequenceData?.proteinSize
      });
    }
  },
  {
    id: "download.teselagenJson",
    label: "Download Teselagen JSON File",
    run: ctx => {
      const props = getDownloadLegacyProps(ctx);
      props.exportSequenceToFile?.("teselagenJson", {
        getAcceptedInsertChars: props.getAcceptedInsertChars
      });
    }
  }
];
