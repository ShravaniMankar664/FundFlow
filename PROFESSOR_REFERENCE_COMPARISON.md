# Professor Reference Comparison — FundFlow

## Source inspected

The exact file `SYbsc Project on Ethereum Report (1).pdf` was opened from `/mnt/c/Users/Shravani/Downloads/`. It contains 43 pages (PDF fingerprint `9303fb2627d8f743a70a263c219c1b29`). Text was extracted from every page, and the complete page set was rendered into four contact sheets and visually inspected. The reference is a land-registration project; only its academic structure and presentation conventions are applied here.

## Page-by-page structure observed

| Reference pages | Observed content |
|---|---|
| 1 | Cover: university, project title, degree-submission statement, course, year, student, guide and acceptance fields |
| 2–3 | Abstract and Acknowledgement |
| 4–6 | Contents, List of Figures, List of Tables |
| 7–10 | Chapter 1, Synopsis: title, guide, problem, abstract, goals/objectives, relevant mathematics, inputs/outputs, success/failure conditions |
| 11–13 | Chapter 2, Technical Keywords: project area and technical terms |
| 14–16 | Chapter 3, Introduction: project idea and motivation |
| 17–22 | Chapter 4, Problem Definition and Scope: problem, goals, scope, constraints, methodology/efficiency, resources and outcome |
| 23–36 | Chapter 5, SRS: purpose/scope/responsibility, users/use cases, use-case diagram, data model, ER, DFD 0/1, activity, NFRs, state model, design constraints and software interfaces |
| 36–37 | Chapter 6, “Detailed Design Document Using Appendix A and B”: architecture and class diagram |
| 38 | Chapter 7, Project Implementation divider |
| 39–41 | Chapter 8, Software Testing: test categories and test-case tables |
| 42–43 | References |

The page sheets show a traditional academic serif layout, centered chapter divider pages, running header/footer and page numbering. The sample uses substantial whitespace on chapter divider pages. Its project-specific diagrams and land-registration text were not copied.

## Requirements traceability

| Professor requirement | Reference page | FundFlow equivalent / current evidence | Status | Required action / verification |
|---|---:|---|---|---|
| University/degree cover, project title, submitted-by and guide | 1 | Markdown cover has title and explicit student/course/college/supervisor/year placeholders | Partial | Fill official identity and degree fields after verified details; source retains placeholders |
| Certificate and department/university acceptance | 1 | Certificate template with supervisor, HOD, date and signature placeholders | Partial | Authorized college personnel must supply wording and sign; none invented |
| Declaration | Front matter | Declaration template | Partial | Replace with college-prescribed text and student signature when available |
| Acknowledgement | p. 3 | Student-written placeholder | Incomplete | Student must provide personal text; no names invented |
| Abstract | p. 2 | Abstract describes the local implementation, contract/API split, tests and limits | Present | Content checked against code and local test record; exact approved length remains institution dependent |
| Contents, lists of figures/tables | pp. 4–6 | All three sections in Markdown; 12 numbered diagrams and tables listed | Present in source | Generated DOCX/PDF structure checked; pagination follows generated output and requires visual review |
| Chapter 1 Synopsis: mathematical model, I/O and success/failure | pp. 7–10 | `1. Synopsis` has title, guide placeholder, problem, abstract, objectives, equations and system conditions | Present | Source heading/content inspection; generated report check pending |
| Chapter 2 Technical Keywords and area | pp. 11–13 | `2. Technical Keywords` describes actual blockchain and stack terms | Present | Technologies checked against workspace manifests/source |
| Chapter 3 Introduction / idea / motivation | pp. 14–16 | `3. Introduction` includes background, problem, motivation, objectives, scope and existing/proposed approaches | Present | Source reviewed; land-registration content excluded |
| Chapter 4 problem, scope, constraints, method, resources/outcome | pp. 17–22 | `4. Problem Definition and Scope`, including hardware/software resource tables and outcome | Present | Resource statements avoid unsupported minimum benchmarks; versions checked against environment/manifests |
| Chapter 5 SRS purpose, roles, usage, use cases | pp. 23–25 | `5. Software Requirement Specification` sections 5.1–5.3 and Tables 5.1–5.2 | Present | Roles and use cases checked against contract/API behavior |
| Use-case, ER/data model, DFD 0/1, activity and state diagrams | pp. 25–33 | Figures 5.1–5.6, including ER/projection, DFD0/1 and state/activity | Present | All 12 SVG/PNG diagrams are available; figure 5.3 API/SQLite spacing was corrected in prior review |
| Non-functional requirements, design constraints, software interfaces | pp. 33–36 | Sections 5.6, 5.8, 5.9 | Present | Explicitly distinguishes contract authority, API, wallet, evidence storage and projection database |
| Chapter 6 detailed design and UML class diagram | pp. 36–37 | `6. Detailed Design Document Using Appendix A and B`; Figures 6.1–6.6 include architecture, new contract class diagram, smart-contract and sequence views | Present | New Figure 6.2 rendered to SVG/PNG and visually inspected; class methods cross-checked against `CampaignFactory.sol` and escrow interfaces |
| Chapter 7 implementation | p. 38 | `7. Project Implementation` covers contracts, backend/evidence, indexing, frontend and wallet | Present | Descriptions checked against current source; no production deployment claimed |
| Chapter 8 testing and case tables | pp. 39–41 | `8. Software Testing`, actual verification record and Appendix B test-case table | Present | Current scoped checks: contract 9, API 18, local E2E 12; no fabricated test outcomes |
| References / bibliography | pp. 42–43 | References section with technical sources | Partial | Access-date placeholders remain; fill only after consulting sources. Citation style may need college confirmation |
| Margins, page numbering, heading/caption hierarchy | All | DOCX generator uses Times New Roman 12 pt body, 16 pt bold chapter headings, 14 pt subsection headings, 1.5 line spacing, justified body and PAGE footer | Programmatic source configuration | Candidate DOCX/PDF must be regenerated and inspected; visual page-by-page review is addressed in the final audit |
| Genuine implementation screenshots | Chapter 7 | Seven genuine local-browser screenshots embedded in Appendix A; explorer is a genuine empty state on local chain | Present with limitation | No campaign was seeded for the capture; no fake campaign list or financial activity shown |

## Structural comparison result

The report source has been reorganized to the reference’s eight numbered chapter titles. The reference uses page 36 for both the end of SRS and start of Chapter 6; generated FundFlow pagination is independent and is not forced to match. The reference labels Chapter 6 with “Using Appendix A and B”; that wording is retained, while FundFlow’s useful screenshots and test cases are placed in Appendices A and B. The reference Chapter 7 appears as a divider page in the supplied sample; FundFlow includes implementation content under that chapter because the application has real implementation evidence to explain.

| Requirement group | Count | Current assessment |
|---|---:|---|
| Front matter and academic identity | 4 | Structure exists; user-specific/institution fields incomplete |
| Chapters 1–4 | 4 | Source sections present and mapped to the reference sequence |
| Chapter 5 SRS and required diagrams | 6 | Present in source; project-specific diagrams retained/added |
| Chapter 6 design | 1 | Present, with distinct contract class diagram |
| Chapter 7 implementation | 1 | Present and matched to implementation |
| Chapter 8 testing | 1 | Present; only executed results reported |
| References and document presentation | 2 | Structure present; access dates and rendered-page QA remain limitations |

The reference comparison is complete as a structural/content comparison based on all 43 pages. Final formatting compliance still depends on institution-provided identity/certificate wording and final visual review of the generated report pages.
