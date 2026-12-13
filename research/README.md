# Barack Obama — conversational experience research

Research foundation for the Historical Figure – Interactive Conversational Experience coursework. The project aims to support free-text educational conversation with a speaking style inspired by Obama's public presidential communication. The core conversational system will be developed separately from this research.

## Research files

| File | Purpose |
|---|---|
| obama-research.md | Historical and biographical background |
| presidential-speech-transcripts.md | Speech catalogue, three full-length texts and 19 excerpts |
| presidential-speeches.json | Structured speech metadata and available transcripts |
| speech-style-analysis.md | Rhetorical analysis, excerpt baseline and full-length text statistics |
| personality-framework.json | Proposed communication rules and illustrative responses |
| references.md | Consolidated source register |

## Scope and methodology

The speech collection covers the presidency (20 January 2009–20 January 2017). It contains 22 records, including three full-length transcripts (2009 and 2013 inaugural addresses and 2017 farewell address) and 19 excerpt-only records. The sample supports preliminary qualitative observations, not representative whole-speech statistics or conclusions about private personality. Factual knowledge and stylistic presentation are separate concerns. Illustrative responses are not authentic quotations.

## Research quality checks

Both JSON files parse successfully. The collection contains 22 unique speech IDs and 36 unique communication rule IDs. All speech dates fall within the presidential period. Speech excerpts and IDs match the Markdown catalogue, and each speech ID appears in the reference register. Framework speech and rule references resolve to existing IDs. The original excerpt baseline contains 340 tokens. The supplementary three-text analysis contains 9220 tokens under the documented cleaning rules.

These checks establish internal consistency, not independent historical accuracy. The research package has subsequently undergone manual review and verification. The communication rules remain design proposals and have not been tested in an application.

## Research provenance

ChatGPT was used to assist with research, source discovery, reference links, speech analysis and the generation of research documents. All research files were subsequently read before being incorporated into the project. The research is intended to inform subsequent design and implementation.

## Dataset revision

One speech record was excluded because its transcript version could not be established consistently. Original identifiers are retained for traceability. The corpus includes three full-length transcripts.
