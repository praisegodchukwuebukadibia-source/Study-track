import { useEffect, useMemo, useRef, useState } from 'react';
import { loadStudyPlan, supabase, supabaseConfigured, supabaseProfile } from './lib/supabase';

const seed = {
  courses: [{ id: 1, name: 'Introduction to Psychology', code: 'PSY 101', credits: 3, score: 84 }, { id: 2, name: 'Statistics for Social Science', code: 'STA 210', credits: 3, score: 76 }, { id: 3, name: 'World Literature', code: 'ENG 204', credits: 2, score: 91 }],
  classes: [{ id: 1, course: 'Introduction to Psychology', venue: 'Hall B · 204', day: 'Monday', time: '09:00' }, { id: 2, course: 'Statistics for Social Science', venue: 'Science · 118', day: 'Tuesday', time: '11:00' }, { id: 3, course: 'World Literature', venue: 'Arts · 302', day: 'Wednesday', time: '14:00' }],
  assignments: [{ id: 1, course: 'PSY 101', topic: 'Research methods reading response', due: '2026-12-05', done: false }, { id: 2, course: 'STA 210', topic: 'Problem set 4', due: '2026-12-08', done: false }, { id: 3, course: 'ENG 204', topic: 'Essay: the modernist voice', due: '2026-12-12', done: false }],
  exams: [{ id: 1, course: 'STA 210', title: 'Statistics midterm', type: 'Exam', date: '2026-12-09', time: '10:30' }, { id: 2, course: 'PSY 101', title: 'Psychology test 2', type: 'Test', date: '2026-12-14', time: '13:00' }],
  scores: [{ id: 1, course: 'PSY 101', title: 'Research methods test', earned: 20, total: 30, date: '2026-11-28' }, { id: 2, course: 'STA 210', title: 'Quiz 3', earned: 24, total: 30, date: '2026-11-25' }], quizResults: [],
};
const emptyStudyPlan = { courses: [], classes: [], assignments: [], exams: [], scores: [], quizResults: [] };

const nav = [['⌂','Dashboard'],['▤','My Courses'],['☷','Assignments'],['◷','Tests & Exams'],['▥','Scores'],['◒','CGPA Tracker'],['▧','Study Materials'],['✧','AI Assistant']];
const fieldLibraries = [
  { keys:['computer','software','computing','information technology'], name:'Computer Science', intro:'Build strong foundations in the systems, structures, and methods behind modern computing.', modules:[
    { title:'Data structures', summary:'Choose a data structure by the operations your program needs. Arrays offer fast indexed access; linked lists support flexible insertion; stacks are last in, first out; queues are first in, first out; trees organize hierarchical data; hash tables map keys to values.', cards:[['When is a hash table useful?','When fast average-case lookup by key matters. Collisions still need handling, and worst-case lookup can be slower.'],['What is the stack rule?','Last in, first out (LIFO): the most recently added item is removed first.']], practice:['Compare a queue and a stack. Give one practical use for each.','Trace the contents of a stack after push(A), push(B), pop(), push(C).'] },
    { title:'Algorithms & complexity', summary:'An algorithm is a finite, precise procedure for solving a problem. Big-O describes how resource use grows with input size; it is not a stopwatch. Test correctness, boundary cases, and complexity separately.', cards:[['What does O(n log n) describe?','A growth rate often seen in efficient comparison sorts, where each level processes n items across about log n levels.'],['Why analyze worst-case complexity?','It gives an upper bound on work for the hardest inputs of a given size.']], practice:['Explain why binary search requires sorted input. State its time complexity.','Find a simple test case that could reveal an off-by-one error in a loop.'] },
    { title:'Databases & SQL', summary:'Relational databases store related records in tables. Primary keys identify rows; foreign keys connect tables. Normalization reduces duplicate data, while joins combine related records for a query.', cards:[['What is a primary key?','A column or set of columns that uniquely identifies each row in a table.'],['What does an INNER JOIN return?','Rows with matching join values in both joined tables.']], practice:['Design two tables for courses and enrollments. Identify their keys.','Write in plain language what a query using WHERE and GROUP BY would do.'] },
  ]},
  { keys:['biology','biological','biomedical','biochemistry','life science'], name:'Biology & Life Sciences', intro:'Review the core patterns of living systems, from cells and inheritance to populations and ecosystems.', modules:[
    { title:'Cell structure & energy', summary:'Cells are the basic units of life. Membranes regulate exchange; ribosomes build proteins; mitochondria support cellular respiration in eukaryotes; chloroplasts capture light energy in plants. Structure relates to function at every scale.', cards:[['Where are proteins assembled?','At ribosomes, which may be free in the cytoplasm or attached to rough endoplasmic reticulum.'],['What is the role of a cell membrane?','It forms a selective boundary and helps regulate what enters and leaves the cell.']], practice:['Compare the main purpose of photosynthesis and cellular respiration.','Predict what may happen to an animal cell placed in a very dilute solution.'] },
    { title:'Genetics & inheritance', summary:'DNA stores hereditary information in nucleotide sequences. Genes can be expressed through transcription and translation. Alleles are variants of a gene; inheritance patterns depend on genotype, environment, and the trait being studied.', cards:[['What is a genotype?','The allele combination an organism carries for a gene or set of genes.'],['What happens during transcription?','A complementary RNA copy is produced from a DNA template.']], practice:['For a simple dominant/recessive trait, cross two heterozygous parents and find expected genotype ratios.','Explain how a mutation can affect a protein without changing its length.'] },
    { title:'Ecology & evolution', summary:'Ecology studies interactions among organisms and environments. Natural selection changes trait frequencies when heritable variation affects reproductive success. Energy flows through food webs while matter cycles through ecosystems.', cards:[['What does natural selection act on directly?','Differences in survival and reproduction among individuals with heritable trait variation.'],['Why is energy lost between trophic levels?','Organisms use much of the energy they take in for metabolism, movement, and heat; not all biomass is eaten or digested.']], practice:['Distinguish an individual adapting during its lifetime from a population evolving across generations.','Draw a simple food chain and identify one possible effect of removing its producer.'] },
  ]},
  { keys:['psychology','counselling','counseling','behavioral science'], name:'Psychology', intro:'Connect behavior and mental processes to evidence, research design, and major explanatory perspectives.', modules:[
    { title:'Research methods', summary:'A research question guides the method. Experiments manipulate an independent variable and measure a dependent variable, ideally with random assignment. Correlation describes association but cannot alone establish causation. Operational definitions make concepts measurable.', cards:[['Why does correlation not prove causation?','A third variable, reverse direction, or coincidence may explain the association.'],['What is random assignment for?','It helps distribute participant differences across conditions, reducing systematic confounding.']], practice:['A study finds sleep and test scores are related. Name two alternative explanations before claiming causation.','Write an operational definition for “study engagement.”'] },
    { title:'Learning & memory', summary:'Learning involves lasting changes in knowledge or behavior. Classical conditioning links stimuli; operant conditioning links behavior and consequences. Memory includes encoding, storage, and retrieval, and recall can be affected by cues and interference.', cards:[['How is negative reinforcement different from punishment?','Negative reinforcement removes something unpleasant to increase a behavior; punishment aims to reduce a behavior.'],['What is retrieval practice?','Actively recalling information from memory, which strengthens later access more than passive rereading alone.']], practice:['Classify a scenario as classical conditioning, operant conditioning, or neither—and explain.','Design a short retrieval-practice routine for a vocabulary topic.'] },
    { title:'Development & cognition', summary:'Developmental psychology examines change and continuity across the lifespan. Cognitive approaches study attention, language, reasoning, and decision-making. Good explanations consider both biological and environmental influences.', cards:[['What is cognitive development concerned with?','How thinking skills such as attention, memory, language, and reasoning change over time.'],['Why use longitudinal research?','It follows the same participants over time, helping study within-person change.']], practice:['Give one strength and one limitation of a cross-sectional developmental study.','Explain how context could affect the interpretation of a cognitive test score.'] },
  ]},
  { keys:['business','management','accounting','marketing','finance','entrepreneur'], name:'Business & Management', intro:'Practice turning business concepts into clear decisions supported by evidence and numbers.', modules:[
    { title:'Accounting fundamentals', summary:'The accounting equation is Assets = Liabilities + Equity. Revenue and expenses affect profit. Accrual accounting records economic activity when earned or incurred, while cash accounting follows cash movement.', cards:[['What does the accounting equation express?','The resources of a business are financed by creditors (liabilities) or owners (equity).'],['What is a balance sheet for?','A snapshot of assets, liabilities, and equity at a point in time.']], practice:['A company buys equipment with cash. Explain the effect on the accounting equation.','Distinguish revenue from cash received using a simple example.'] },
    { title:'Marketing & customers', summary:'Marketing begins with understanding customer needs and the value offered. Segmentation groups customers; targeting selects a group; positioning communicates a distinct place in that group’s mind. Measure outcomes against a defined objective.', cards:[['What is a target market?','The customer group a business chooses to serve with its offer and marketing activity.'],['Why define a marketing objective?','It makes the intended result measurable and helps evaluate whether a strategy worked.']], practice:['Create a segmentation idea for a campus meal service and explain one risk.','Choose a measurable objective for a product launch.'] },
    { title:'Strategy & operations', summary:'Strategy connects organizational goals to choices about customers, capabilities, and competition. Operations transform inputs into goods or services. Analyze trade-offs, constraints, costs, and measures of quality.', cards:[['What is a competitive advantage?','A capability or position that lets an organization create value more effectively than relevant alternatives.'],['What is a bottleneck?','A constrained step that limits the throughput of the overall process.']], practice:['Map a simple service process and identify a possible bottleneck.','Explain one trade-off between lower cost and faster delivery.'] },
  ]},
  { keys:['engineering','mechanical','electrical','civil','chemical engineering'], name:'Engineering', intro:'Strengthen problem setup: define the system, draw it, state assumptions, and check units before calculating.', modules:[
    { title:'Statics & forces', summary:'A body in static equilibrium has zero net force and zero net moment. Draw a free-body diagram, resolve forces into components, and apply equilibrium equations. State sign conventions and support reactions clearly.', cards:[['What does static equilibrium require?','The vector sum of forces and the sum of moments about any point must both be zero.'],['Why draw a free-body diagram?','It isolates the object and makes every external force and moment explicit.']], practice:['Draw a free-body diagram for a beam with a point load and two supports.','Explain how changing the moment reference point can simplify a calculation.'] },
    { title:'Circuits & systems', summary:'Ohm’s law relates voltage, current, and resistance: V = IR for an ideal resistor. Kirchhoff’s current law follows conservation of charge at a node; voltage law follows energy conservation around a loop.', cards:[['What does Kirchhoff’s current law say?','The algebraic sum of currents at a node is zero: current entering equals current leaving.'],['What is the unit of resistance?','The ohm (Ω).']], practice:['A 12 V source is across a 4 Ω resistor. Find current and show units.','Describe one step to check a circuit solution for sign or unit errors.'] },
    { title:'Thermodynamics & energy', summary:'Thermodynamics tracks energy, heat, and work in defined systems. Choose a system boundary and sign convention before using a first-law energy balance. Distinguish state properties from path-dependent transfers.', cards:[['What is a system boundary?','The chosen surface separating the system being analyzed from its surroundings.'],['Why state sign conventions?','Heat and work signs depend on convention; stating it prevents inconsistent balances.']], practice:['List the energy transfers that may cross the boundary of a heated closed vessel.','Explain the difference between temperature and thermal energy.'] },
  ]},
  { keys:['mathematics','math','statistics','data science','actuarial'], name:'Mathematics & Statistics', intro:'Use definitions, worked reasoning, and interpretation together; a correct result should also answer the question asked.', modules:[
    { title:'Calculus & change', summary:'A derivative describes instantaneous rate of change and local slope. An integral accumulates quantities over an interval. The Fundamental Theorem of Calculus links differentiation and integration under suitable conditions.', cards:[['What does the derivative represent in context?','The instantaneous rate at which the output changes with respect to the input.'],['What does a definite integral represent?','Accumulated signed quantity over an interval, often area or total change.']], practice:['Interpret the units of a derivative if distance is measured in meters and time in seconds.','Explain how you would check a critical point for a local maximum or minimum.'] },
    { title:'Linear algebra', summary:'Vectors represent quantities with magnitude and direction. Matrices represent linear transformations and systems. Linear independence means no vector in a set can be built from the others; rank measures independent dimensions in the matrix.', cards:[['What does matrix rank tell you?','The number of linearly independent rows or columns; it indicates the dimension of the image.'],['When is a system consistent?','When at least one vector solves every equation; in row reduction, no row can imply 0 = nonzero.']], practice:['Describe what a pivot position means after row reduction.','Give a geometric interpretation of multiplying a vector by a matrix.'] },
    { title:'Probability & data', summary:'Probability quantifies uncertainty under a model. A sample statistic estimates a population quantity. Confidence intervals express uncertainty in an estimation procedure; they do not mean a fixed parameter randomly changes after sampling.', cards:[['What does a p-value mean?','Assuming the null model, it is the probability of data at least as extreme as observed—not the probability the null is true.'],['Why use random sampling?','To make the sample more representative and support valid population inference.']], practice:['Explain the difference between a population parameter and a sample statistic.','Name one source of bias that a larger sample size does not automatically fix.'] },
  ]},
  { keys:['economics','econometric'], name:'Economics', intro:'Use economic models to explain choices, incentives, markets, and policy while stating each model’s assumptions.', modules:[
    { title:'Microeconomics & markets', summary:'Demand and supply summarize how buyers and sellers respond to prices and other factors. A change in price moves along a curve; a change in a determinant shifts the curve. Equilibrium is where planned quantity supplied equals quantity demanded.', cards:[['What causes movement along a demand curve?','A change in the good’s own price, holding other determinants constant.'],['What is opportunity cost?','The value of the best alternative forgone when making a choice.']], practice:['Explain how a new production technology might affect market equilibrium.','Give an example of an explicit and an implicit cost.'] },
    { title:'Macroeconomic indicators', summary:'GDP measures the market value of final goods and services produced within a country over a period. Inflation tracks changes in a price index. Unemployment measures people without work who are available and actively seeking work under a stated definition.', cards:[['What does real GDP adjust for?','Price changes, so output can be compared across time in constant-price terms.'],['What is inflation?','A sustained increase in the general price level, measured with a price index.']], practice:['Distinguish nominal GDP growth from real GDP growth.','Explain why an unemployment rate alone does not describe every labor-market condition.'] },
    { title:'Evidence & policy', summary:'Economic claims can be positive (descriptive or predictive) or normative (value-based). Causal inference asks what would have happened to the same unit under an alternative treatment, a counterfactual that research designs try to estimate.', cards:[['What is a confounder?','A variable associated with both treatment and outcome that can distort a causal estimate.'],['What makes a claim normative?','It involves values or judgments about what should happen.']], practice:['Separate the positive and normative parts of a short policy argument.','Name one reason a simple before-and-after comparison may mislead.'] },
  ]},
  { keys:['chemistry','chemical science'], name:'Chemistry', intro:'Connect particle-level models to observable evidence, balanced equations, and quantitative problem solving.', modules:[
    { title:'Atoms, bonding & structure', summary:'Atomic structure and electron arrangement help explain periodic trends and bonding. Ionic bonding involves electrostatic attraction between ions; covalent bonding involves shared electron pairs. Molecular shape influences polarity and intermolecular behavior.', cards:[['What does electronegativity describe?','An atom’s relative tendency to attract shared electrons in a chemical bond.'],['Why does molecular shape matter?','It affects how bond dipoles combine and how molecules interact with each other.']], practice:['Draw a Lewis structure for a simple molecule and check its valence electron count.','Explain why a polar bond does not always make a polar molecule.'] },
    { title:'Reactions & stoichiometry', summary:'A balanced chemical equation conserves atoms and charge. Stoichiometry uses mole ratios from the equation to relate reactants and products. Convert units carefully and identify the limiting reagent before calculating theoretical yield.', cards:[['What does a coefficient in a balanced equation represent?','A mole ratio between substances in the reaction.'],['What is the limiting reagent?','The reactant consumed first, which limits the maximum amount of product.']], practice:['Balance a reaction, then explain how its coefficients set the mole ratios.','Outline how you would find the limiting reagent when given two reactant amounts.'] },
    { title:'Equilibrium & kinetics', summary:'Reaction rate describes how concentration changes with time. Equilibrium is dynamic: forward and reverse reactions continue at equal rates. Concentration, pressure, and temperature changes can shift equilibrium according to the reaction and conditions.', cards:[['What is dynamic equilibrium?','A state where opposing reaction rates are equal, so macroscopic concentrations remain constant.'],['What does a catalyst change?','It provides a lower-activation-energy pathway and speeds approach to equilibrium without changing the equilibrium position.']], practice:['Distinguish reaction rate from equilibrium position.','Predict qualitatively how adding a reactant may affect a system at equilibrium.'] },
  ]},
  { keys:['physics','astronomy','astrophysics'], name:'Physics', intro:'Translate physical situations into models, diagrams, equations, and checks against units and limiting cases.', modules:[
    { title:'Motion & forces', summary:'Kinematics relates position, velocity, and acceleration. Newton’s laws connect net force to changes in motion. Choose a coordinate system, identify forces on a free-body diagram, and distinguish mass from weight.', cards:[['What does Newton’s second law state?','The net force on an object equals its mass times its acceleration: ΣF = ma.'],['What is the difference between speed and velocity?','Speed is scalar magnitude; velocity includes direction.']], practice:['Sketch velocity versus time for an object that speeds up uniformly.','For a block on a table, list all forces acting on the block and their directions.'] },
    { title:'Energy & momentum', summary:'Work transfers energy when a force acts through displacement. Conservation of energy is useful when internal details are complex; momentum conservation is useful for isolated interactions. Select a system and account for external transfers.', cards:[['When is momentum conserved?','For a system with negligible net external impulse over the interval considered.'],['What is power?','The rate at which work is done or energy is transferred.']], practice:['Compare an energy approach with a force-and-acceleration approach for a falling object.','State which information you need to analyze a one-dimensional collision.'] },
    { title:'Waves & electricity', summary:'Waves transfer energy and information; their speed relates to frequency and wavelength. Electric fields describe force per unit charge, and circuits use conservation of charge and energy to relate currents and voltages.', cards:[['How are wave speed, frequency, and wavelength related?','For a periodic wave, speed = frequency × wavelength.'],['What does electric potential difference measure?','Energy transferred per unit charge between two points.']], practice:['If wave frequency doubles while speed stays constant, what happens to wavelength?','Explain why current is the same through components connected in series.'] },
  ]},
  { keys:['education','teaching','pedagogy'], name:'Education', intro:'Connect learning theory, inclusive teaching, assessment, and reflection to the learners and contexts in your courses.', modules:[
    { title:'Learning theories', summary:'Learning theories offer different lenses on how people acquire knowledge and skills. Compare what each lens explains, what evidence it uses, and how context, prior knowledge, and interaction shape learning.', cards:[['What is scaffolding in learning?','Temporary support that helps a learner perform a task and is adjusted as competence grows.'],['Why activate prior knowledge?','New ideas are easier to connect, interpret, and retrieve when linked to what learners already know.']], practice:['Choose a topic and outline one scaffolded progression from beginner to independent practice.','Compare two learning theories using one classroom scenario.'] },
    { title:'Assessment & feedback', summary:'Formative assessment informs next steps during learning; summative assessment evaluates achievement at a point in time. Useful feedback is timely, specific, actionable, and tied to clear criteria.', cards:[['What makes feedback actionable?','It identifies a specific next step the learner can apply to improve the work.'],['What is a rubric useful for?','Making criteria and performance levels explicit for feedback and evaluation.']], practice:['Draft one criterion and three performance levels for a short assignment.','Turn “good job” into feedback that names an observed strength and a next step.'] },
    { title:'Lesson design & inclusion', summary:'Plan from learning outcomes: align activities and assessments to what students should be able to do. Consider varied access needs, prior experience, language, and ways students can demonstrate learning.', cards:[['What is constructive alignment?','Coordinating learning outcomes, teaching activities, and assessment so they support the same goals.'],['Why offer multiple ways to engage?','Learners have different needs and strengths; flexible paths can improve access while preserving the learning goal.']], practice:['Write one measurable learning outcome and align an activity and assessment to it.','Identify an access barrier in a lesson plan and propose a practical adjustment.'] },
  ]},
  { keys:['law','legal','criminology','justice'], name:'Law & Legal Studies', intro:'Build legal analysis by identifying the issue, rule, relevant facts, application, and a qualified conclusion.', modules:[
    { title:'Case reading & issue spotting', summary:'Read a judgment to identify procedural posture, material facts, legal issue, holding, rule, and reasoning. Distinguish binding authority from persuasive authority using jurisdiction and court hierarchy relevant to your course.', cards:[['What is a holding?','The court’s resolution of a legal issue necessary to its decision.'],['Why note jurisdiction?','It helps determine whether a decision is binding, persuasive, or not applicable to the problem.']], practice:['Create a one-sentence issue statement from a short hypothetical.','Separate material facts from background details in a case you are studying.'] },
    { title:'Statutory interpretation', summary:'Start with the statutory text and definitions. Then follow the interpretive methods taught in your jurisdiction and course. Read provisions in context and connect each element to the facts rather than assuming a conclusion.', cards:[['Why check statutory definitions?','A defined term may have a specific meaning that differs from ordinary usage.'],['What is an element-by-element analysis?','Testing each required part of a rule against the available facts separately.']], practice:['Turn a rule with three elements into a checklist for a hypothetical.','Identify what additional fact would most change your analysis.'] },
    { title:'Legal writing & argument', summary:'Use a clear issue-rule-application-conclusion structure. State counterarguments fairly, support propositions with authority, and distinguish what the source establishes from what you infer.', cards:[['What should the application section do?','Connect each legal rule to specific facts and explain why those facts matter.'],['Why address counterarguments?','It tests the strength of the reasoning and makes the final position more balanced.']], practice:['Write a short application paragraph using one rule and two facts.','Draft a counterargument that a reasonable opposing party could make.'] },
  ]},
];
const studyLibraryFor = (field, courses) => {
  const normalized = String(field || '').toLowerCase();
  const matched = fieldLibraries.find((library) => library.keys.some((key) => normalized.includes(key)));
  if (matched) return matched;
  const courseNames = courses.length ? courses.slice(0, 3).map((course) => course.name || course.code) : [`${field || 'Your field'} foundations`, 'Core concepts & terminology', 'Applying what you learn'];
  return { name: field || 'Choose a field', intro: `A starter study pack for ${field || 'your field of study'}. Add your actual courses to make the practice prompts more specific.`, modules: courseNames.map((name, index) => ({ title: name, summary:`Build a one-page guide for ${name}: define its key terms, explain the main ideas in your own words, connect each idea to an example from your lecture or textbook, and note one question to ask in class. Return to this guide after each study session and update it with what you have learned.`, cards:[[`What should I learn first in ${name}?`,'Start with the learning outcomes and vocabulary from your official course outline. Explain each central idea without looking, then check your explanation against class materials.'],[`How can I check my understanding of ${name}?`,'Solve a new example, explain your reasoning aloud, and identify where your answer differs from the course rubric or worked examples.']], practice:[`List three central ideas from ${name} and explain how they relate.`,`Create a new example or problem for ${name}, solve it, then check each step against your lecture notes.`] })) };
};
const freeResources = [
  { keys:['computer','software','computing','information technology'], books:[['Introduction to Computer Science','LibreTexts Commons','Open textbook catalog for computing topics.','https://commons.libretexts.org/'],['MIT OpenCourseWare: Computer Science','MIT OCW','Free syllabi, notes, problem sets, and exams from computer science courses.','https://ocw.mit.edu/search/?q=computer%20science'],['OpenStax textbooks','OpenStax','Browse free online and PDF textbooks by subject.','https://openstax.org/subjects']] },
  { keys:['biology','biological','biomedical','biochemistry','life science'], books:[['Biology 2e','OpenStax','Free online/PDF textbook covering cell biology, genetics, evolution, and ecology.','https://openstax.org/details/books/biology-2e'],['Anatomy and Physiology 2e','OpenStax','Open textbook for human anatomy and physiology courses.','https://openstax.org/details/books/anatomy-and-physiology-2e'],['Biology LibreTexts','LibreTexts','Open textbook library with subject bookshelves and learning objects.','https://bio.libretexts.org/']] },
  { keys:['psychology','counselling','counseling','behavioral science'], books:[['Psychology 2e','OpenStax','Free introductory psychology textbook, including research methods and cognition.','https://openstax.org/details/books/psychology-2e'],['Social Sciences LibreTexts','LibreTexts','Open books and learning materials across social science subjects.','https://socialsci.libretexts.org/'],['MIT OpenCourseWare: Psychology','MIT OCW','Free course materials and readings for psychology topics.','https://ocw.mit.edu/search/?q=psychology']] },
  { keys:['business','management','accounting','marketing','finance','entrepreneur'], books:[['Introduction to Business','OpenStax','Open textbook for core business concepts.','https://openstax.org/details/books/introduction-business'],['Business LibreTexts','LibreTexts','Open business textbooks and learning materials.','https://biz.libretexts.org/'],['MIT OpenCourseWare: Management','MIT OCW','Free course notes, assignments, and readings.','https://ocw.mit.edu/search/?q=management']] },
  { keys:['engineering','mechanical','electrical','civil','chemical engineering'], books:[['University Physics','OpenStax','Free university-level physics text useful for engineering foundations.','https://openstax.org/details/books/university-physics-volume-1'],['Engineering LibreTexts','LibreTexts','Open engineering textbooks, modules, and course resources.','https://eng.libretexts.org/'],['MIT OpenCourseWare: Engineering','MIT OCW','Free engineering lecture notes, problem sets, and exams.','https://ocw.mit.edu/search/?d=Engineering']] },
  { keys:['mathematics','math','statistics','data science','actuarial'], books:[['Calculus Volume 1','OpenStax','Free online/PDF textbook on functions, limits, derivatives, and integration.','https://openstax.org/details/books/calculus-volume-1'],['Statistics LibreTexts','LibreTexts','Open bookshelves and activities for statistics and data analysis.','https://stats.libretexts.org/'],['Mathematics LibreTexts','LibreTexts','Open textbooks and learning objects across mathematics.','https://math.libretexts.org/']] },
  { keys:['economics','econometric'], books:[['Principles of Economics 3e','OpenStax','Free introductory microeconomics and macroeconomics text.','https://openstax.org/details/books/principles-economics-3e'],['Business LibreTexts','LibreTexts','Open economics, finance, and business textbooks.','https://biz.libretexts.org/'],['MIT OpenCourseWare: Economics','MIT OCW','Free courses with notes, problem sets, and exams.','https://ocw.mit.edu/search/?q=economics']] },
  { keys:['law','legal','criminology','justice'], books:[['Open Textbook Library: Law','Open Textbook Library','Browse open textbooks and reviews in law and legal studies.','https://open.umn.edu/opentextbooks/subjects/law'],['Humanities LibreTexts','LibreTexts','Open bookshelves for humanities, writing, history, and related fields.','https://human.libretexts.org/'],['American Government 4e','OpenStax','Free textbook covering government and public-policy foundations.','https://openstax.org/books/american-government-4e/pages/preface']] },
  { keys:['chemistry','chemical science'], books:[['Chemistry 2e','OpenStax','Free general chemistry textbook with practice exercises.','https://openstax.org/details/books/chemistry-2e'],['Chemistry LibreTexts','LibreTexts','Open chemistry textbooks, simulations, and course materials.','https://chem.libretexts.org/'],['MIT OpenCourseWare: Chemistry','MIT OCW','Free course materials and problem sets.','https://ocw.mit.edu/search/?q=chemistry']] },
  { keys:['physics','astronomy','astrophysics'], books:[['University Physics Volume 1','OpenStax','Free online/PDF textbook for university physics.','https://openstax.org/details/books/university-physics-volume-1'],['Physics LibreTexts','LibreTexts','Open physics textbooks and learning objects.','https://phys.libretexts.org/'],['MIT OpenCourseWare: Physics','MIT OCW','Free lecture notes, assignments, and exams.','https://ocw.mit.edu/search/?q=physics']] },
  { keys:['nursing','medicine','medical','health science','public health','pharmacy'], books:[['Anatomy and Physiology 2e','OpenStax','Free foundational anatomy and physiology textbook.','https://openstax.org/details/books/anatomy-and-physiology-2e'],['Fundamentals of Nursing','OpenStax','Free nursing fundamentals textbook.','https://openstax.org/details/books/fundamentals-nursing'],['Medicine LibreTexts','LibreTexts','Open health-science and medicine learning library.','https://med.libretexts.org/']] },
  { keys:['education','teaching','pedagogy'], books:[['Education resources','Open Textbook Library','Browse open education textbooks and reviews.','https://open.umn.edu/opentextbooks/subjects/education'],['Social Sciences LibreTexts','LibreTexts','Open education and social-science learning materials.','https://socialsci.libretexts.org/'],['MIT OpenCourseWare: Education','MIT OCW','Free education-related course materials and readings.','https://ocw.mit.edu/search/?q=education']] },
];
const freeResourcesFor = (field) => freeResources.find((item) => item.keys.some((key) => String(field || '').toLowerCase().includes(key)))?.books || [['OpenStax free textbooks','OpenStax','Browse the free textbook catalog by subject.','https://openstax.org/subjects'],['LibreTexts Commons','LibreTexts','Search open textbooks from multiple subject libraries.','https://commons.libretexts.org/'],['MIT OpenCourseWare','MIT OCW','Browse free course materials and assessments from MIT.','https://ocw.mit.edu/']];
const quizQuestionsFor = (library) => {
  const cards = library.modules.flatMap((module) => module.cards.map(([question, answer]) => ({ question, answer, topic: module.title })));
  const answers = [...new Set(cards.map((card) => card.answer))];
  return cards.map((card, index) => {
    const distractors = answers.filter((answer) => answer !== card.answer);
    while (distractors.length < 3) distractors.push(['Review the course learning outcomes and examples.','Define the key terms, then apply them to a new example.','Check the assumptions and units before choosing an answer.'][distractors.length]);
    const options = [card.answer, ...distractors.slice(index % Math.max(1, distractors.length - 2), index % Math.max(1, distractors.length - 2) + 3)].slice(0,4).sort(() => Math.random() - .5);
    return { ...card, options, correctIndex: options.indexOf(card.answer) };
  });
};
const buildAssistantReply = (prompt, mode, field, courses, previousMessages = []) => {
  const library = studyLibraryFor(field, courses);
  const hasFollowUpIntent = /simpler|simply|simple words|example|more detail|say that again|repeat|why|quiz me|test me/i.test(prompt);
  const previousPrompt = hasFollowUpIntent ? [...previousMessages].reverse().find((message) => message.role === 'user')?.text : '';
  const isFollowUp = hasFollowUpIntent && Boolean(previousPrompt);
  const searchPrompt = previousPrompt || prompt;
  const words = String(searchPrompt).toLowerCase().match(/[a-z0-9]{3,}/g) || [];
  const stopWords = new Set(['the','and','for','with','what','how','why','can','you','help','please','explain','about','from','this','that','make','give','some','into','based','questions','question','practice','outline','study']);
  const keywords = [...new Set(words.filter((word) => !stopWords.has(word)))];
  const matches = library.modules.flatMap((module) => module.cards.map(([question, answer]) => ({ module, question, answer })));
  const best = matches.map((item) => {
    const text = `${item.module.title} ${item.module.summary} ${item.question} ${item.answer}`.toLowerCase();
    return { ...item, score: keywords.reduce((score, word) => score + (text.includes(word) ? (item.module.title.toLowerCase().includes(word) ? 3 : 1) : 0), 0) };
  }).sort((a,b) => b.score-a.score)[0];
  if (!isFollowUp && (mode === 'Generate practice' || /practice (quiz|questions|set)|from (my )?outline|course outline/i.test(prompt))) {
    const outlineText = String(prompt).replace(/^(please\s+)?(make|create|generate)\s+(practice\s+)?(questions|a\s+set)?\s*(from\s+(my\s+)?outline)?\s*:?/i,'').trim();
    const topics = outlineText ? outlineText.split(/[\n,;]+/).map((part) => part.trim()).filter((part) => part.length > 2 && !/^(my )?(course )?outline$/i.test(part)).slice(0,4) : [];
    const usableTopics = topics.length ? topics : library.modules.slice(0,3).map((module) => module.title);
    return `Let’s turn those topics into active recall for ${library.name}. Try answering before you open the guide:\n\n${usableTopics.map((topic,index) => {
      const match = matches.find((item) => `${item.module.title} ${item.question} ${item.answer}`.toLowerCase().includes(topic.toLowerCase().split(/\s+/)[0]));
      return `${index+1}. ${topic}: Explain the central idea and connect it to a new example.\nAnswer guide: ${match?.answer || 'Define the key terms, describe how the idea works, and support your explanation with an example from your course materials.'}`;
    }).join('\n\n')}\n\nWant me to make these multiple-choice questions, or should we work through your answer to one of them?`;
  }
  if (best?.score > 0) {
    const practice = best.module.practice[0];
    if (isFollowUp && /quiz me|test me/i.test(prompt)) return `Quick check on ${best.module.title}: ${practice}\n\nReply with your reasoning, and I’ll help you compare it with this key idea: ${best.answer}`;
    if (isFollowUp && /example/i.test(prompt)) return `Sure. Let’s apply your question about “${previousPrompt}” to a fresh case: ${practice}\n\nUse this key idea as you work: ${best.answer}\n\nWhat would your first step be? Send it here and we’ll work through it.`;
    if (isFollowUp) return `Sure. Let’s stay with your question about “${previousPrompt}.” In simpler terms: ${best.answer}\n\nTo make it concrete, try this: ${practice}\n\nWhat would you answer first?`;
    return `Good question. In the ${best.module.title} module, ${best.answer}\n\nA useful way to remember it: connect the definition to a specific example from your course. Try this next: ${practice}\n\nWould you like me to explain that in simpler words, or try a worked example together?`;
  }
  if (/^(hi|hello|hey|good morning|good afternoon)[!. ]*$/i.test(prompt)) return `Hi! What are you studying in ${library.name} today? You can ask about a topic, paste an assignment question, or switch to “Practice from outline” and paste your course topics.`;
  return `I’m ready to work through that with you. I don’t have a prepared note for that exact topic in ${library.name} yet. Could you tell me which course it’s from or paste the relevant line from your outline?\n\nI can help with ${library.modules.slice(0,3).map((module) => module.title).join(', ')}. If you paste a topic, I’ll explain the key idea and ask you a quick check-in question.`;
};
const readAccounts = () => { try { return JSON.parse(localStorage.getItem('scholars-track-accounts') || '[]'); } catch { return []; } };
const profileFromAccount = ({ passwordHash, ...profile }) => profile;
const profileStorageId = (profile) => profile?.email?.toLowerCase() || (profile?.provider && profile?.providerId ? `${profile.provider}-${profile.providerId}` : 'demo');
const readSessionProfile = () => { try { const email = localStorage.getItem('scholars-track-session'); return readAccounts().find((account) => account.email === email) ? profileFromAccount(readAccounts().find((account) => account.email === email)) : null; } catch { return null; } };
const readDataFor = (profile) => { try { const key = profile ? `scholars-track-data:${profileStorageId(profile)}` : 'scholars-track-data'; const stored = localStorage.getItem(key); return { ...(profile ? emptyStudyPlan : seed), ...(stored ? JSON.parse(stored) : {}) }; } catch { return profile ? emptyStudyPlan : seed; } };
const suggestSchoolFromEmail = (email) => { const domain = String(email || '').toLowerCase().split('@')[1]; if (!domain || /^(gmail|googlemail|outlook|hotmail|yahoo|icloud|live|protonmail|aol)\./.test(domain)) return ''; const parts = domain.split('.').filter((part) => !['edu','ac','uk','org','com','net','student','students','mail','za','gh','ng','ke'].includes(part)); const candidate = parts[0]; return candidate ? candidate.replace(/[-_]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()) : ''; };
const hashPassword = async (password) => { const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password)); return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2,'0')).join(''); };
const initials = (name = '') => name.trim().split(/\s+/).slice(0,2).map((part) => part[0]?.toUpperCase() || '').join('') || 'ST';
const dayLabel = (d) => d ? new Date(`${d}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—';
const daysUntil = (d) => Math.ceil((new Date(`${d}T23:59:59`) - new Date()) / 86400000);
const average = (arr) => arr.length ? Math.round(arr.reduce((sum, item) => sum + item.score, 0) / arr.length) : 0;
const gradePoint = (score) => score >= 70 ? 5 : score >= 60 ? 4 : score >= 50 ? 3 : score >= 45 ? 2 : score >= 40 ? 1 : 0;

export default function App() {
  const [currentUser, setCurrentUser] = useState(readSessionProfile);
  const [data, setData] = useState(() => readDataFor(readSessionProfile()));
  const [page, setPage] = useState(() => readSessionProfile() ? 'Dashboard' : 'Landing');
  const [loggedIn, setLoggedIn] = useState(() => Boolean(readSessionProfile()));
  const [authMode, setAuthMode] = useState('Sign in');
  const [authError, setAuthError] = useState('');
  const [modal, setModal] = useState('');
  const [toastText, setToastText] = useState('');
  const [toastType, setToastType] = useState('success');
  const [form, setForm] = useState({});
  const [gradeNeed, setGradeNeed] = useState(null);
  const [assistantMode, setAssistantMode] = useState('Explain a question');
  const [assistantInput, setAssistantInput] = useState('');
  const [assistantMessages, setAssistantMessages] = useState([{ id: 'hello', role: 'assistant', text: 'Hi! I’m your Scholars Track study coach. Ask me about a topic, a difficult question, or paste your outline and we’ll work through it together.' }]);
  const [studyField, setStudyField] = useState(() => readSessionProfile()?.program || localStorage.getItem('scholars-track-demo-field') || 'Computer Science');
  const [darkTheme, setDarkTheme] = useState(() => localStorage.getItem('scholars-track-theme') === 'dark');
  const [cloudUserId, setCloudUserId] = useState(null);
  const [cloudPlanReady, setCloudPlanReady] = useState(false);
  const [cloudSyncStatus, setCloudSyncStatus] = useState(supabaseConfigured ? 'idle' : 'off');

  useEffect(() => { const key = currentUser ? `scholars-track-data:${profileStorageId(currentUser)}` : 'scholars-track-data'; localStorage.setItem(key, JSON.stringify(data)); }, [data, currentUser]);
  useEffect(() => { setStudyField(currentUser ? currentUser.program || '' : localStorage.getItem('scholars-track-demo-field') || 'Computer Science'); }, [currentUser]);
  useEffect(() => {
    localStorage.setItem('scholars-track-theme', darkTheme ? 'dark' : 'light');
    document.documentElement.dataset.theme = darkTheme ? 'dark' : 'light';
  }, [darkTheme]);
  useEffect(() => {
    let active = true;
    const query = new URLSearchParams(window.location.search);
    if (query.has('oauth_error')) notify('Sign-in could not be completed. Check provider credentials and callback URLs.');
    if (query.has('oauth') || query.has('oauth_error')) window.history.replaceState({}, '', window.location.pathname);
    if (!import.meta.env.PROD) {
      fetch('/auth/me').then((response) => response.ok ? response.json() : null).then((result) => {
        if (!active || !result?.user) return;
        const providerProfile = result.user;
        const key = profileStorageId(providerProfile);
        let saved = {};
        try { saved = JSON.parse(localStorage.getItem(`scholars-track-profile:${key}`) || '{}'); } catch { saved = {}; }
        const profile = { ...saved, ...providerProfile };
        setCurrentUser(profile); setData(readDataFor(profile)); setLoggedIn(true); setPage('Dashboard'); notify(`Signed in with ${profile.provider || 'your account'}.`, 'success');
      }).catch(() => {});
    }
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.auth.getSession().then(async ({ data, error }) => {
      if (!active) return;
      if (error) { setCloudSyncStatus('error'); return; }
      if (data.session?.user) await activateSupabaseUser(data.session.user, 'Your Supabase study space is ready.');
    }).catch(() => { if (active) setCloudSyncStatus('error'); });
    return () => { active = false; };
  }, []);
  const notify = (message, type = 'success') => { setToastText(message); setToastType(type); window.clearTimeout(notify.timer); notify.timer = window.setTimeout(() => setToastText(''), 3600); };
  const activateSupabaseUser = async (user, successMessage) => {
    const profile = supabaseProfile(user);
    localStorage.removeItem('scholars-track-session');
    setCurrentUser(profile); setStudyField(profile.program || ''); setCloudUserId(user.id); setCloudPlanReady(false); setCloudSyncStatus('loading');
    setData(emptyStudyPlan); setLoggedIn(true); setPage('Dashboard');
    try {
      const plan = await loadStudyPlan(user.id, emptyStudyPlan);
      setData(plan); setCloudPlanReady(true); setCloudSyncStatus('synced');
      if (successMessage) notify(successMessage, 'success');
    } catch (error) {
      setData(readDataFor(profile)); setCloudSyncStatus('error');
      notify(`Supabase could not load the study plan: ${error.message || 'check your table and RLS setup.'}`, 'error');
    }
  };
  useEffect(() => {
    if (!supabase || !cloudUserId || !cloudPlanReady) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setCloudSyncStatus('saving');
      const { error } = await supabase.from('student_study_plans').upsert({ user_id: cloudUserId, study_plan: data, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
      if (cancelled) return;
      setCloudSyncStatus(error ? 'error' : 'synced');
    }, 450);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [data, cloudUserId, cloudPlanReady]);
  const open = (name) => { setForm({}); setModal(name); };
  const update = (key, value) => setForm((old) => ({ ...old, [key]: value }));
  const go = (target) => { setPage(target); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const changeStudyField = (value) => {
    setStudyField(value);
    if (currentUser) {
      const profile = { ...currentUser, program: value };
      const accounts = readAccounts().map((account) => account.email === currentUser.email ? { ...account, program: value } : account);
      localStorage.setItem('scholars-track-accounts', JSON.stringify(accounts));
      localStorage.setItem(`scholars-track-profile:${profileStorageId(profile)}`, JSON.stringify(profile));
      setCurrentUser(profile);
      if (supabase && cloudUserId) supabase.auth.updateUser({ data: { program: value } }).then(({ error }) => { if (error) notify('Your field changed locally, but Supabase could not update your profile.', 'error'); });
    } else localStorage.setItem('scholars-track-demo-field', value);
  };
  const beginSocialSignIn = async (provider) => {
    if (!supabase) {
      setAuthError('Social sign-in needs the Supabase project URL and publishable key configured. Add them to .env and restart the app.');
      return;
    }
    const supabaseProvider = provider === 'x' ? 'twitter' : provider;
    try {
      const settingsResponse = await fetch(`${import.meta.env.VITE_SUPABASE_URL.replace(/\/$/, '')}/auth/v1/settings`, {
        headers: { apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
      });
      if (settingsResponse.ok) {
        const settings = await settingsResponse.json();
        if (settings.external?.[supabaseProvider] !== true) {
          setAuthError(provider === 'x'
            ? 'X/Twitter sign-in is not enabled in this Supabase project. Enable and save the X/Twitter provider in Supabase Authentication settings.'
            : `${provider[0].toUpperCase()}${provider.slice(1)} sign-in is not enabled in this Supabase project. Enable and save that provider in Supabase Authentication settings.`);
          return;
        }
      }
    } catch {}
    const { error } = await supabase.auth.signInWithOAuth({ provider: supabaseProvider, options: { redirectTo: window.location.origin } });
    if (error) setAuthError(error.message);
  };
  const signOut = async () => {
    if (supabase && cloudUserId) await supabase.auth.signOut();
    fetch('/auth/logout', { method: 'POST' }).catch(() => {});
    localStorage.removeItem('scholars-track-session');
    setCloudUserId(null); setCloudPlanReady(false); setCloudSyncStatus(supabaseConfigured ? 'idle' : 'off');
    setCurrentUser(null); setData(readDataFor(null)); setLoggedIn(false); go('Landing');
  };
  const add = (key, item) => { setData((old) => ({ ...old, [key]: [...old[key], { id: Date.now(), ...item }] })); setModal(''); notify('Saved to your study plan.'); };
  const saveQuizResult = (result) => { setData((old) => ({ ...old, quizResults: [result, ...(old.quizResults || [])] })); notify(`Quiz saved: ${result.score}/${result.total} correct.`); };
  const cgpa = useMemo(() => {
    const credits = data.courses.reduce((n,c) => n + Number(c.credits || 0), 0);
    return credits ? (data.courses.reduce((n,c) => n + gradePoint(Number(c.score || 0)) * Number(c.credits || 0), 0) / credits).toFixed(2) : '0.00';
  }, [data.courses]);

  const submitAuth = async (e, details) => {
    e.preventDefault(); setAuthError('');
    const email = details.email.trim().toLowerCase();
    if (supabase) {
      try {
        if (authMode === 'Create account') {
          const { data: result, error } = await supabase.auth.signUp({ email, password: details.password, options: { emailRedirectTo: window.location.origin, data: { full_name: details.name.trim(), school: details.school.trim() || suggestSchoolFromEmail(email), program: details.program.trim(), year: details.year } } });
          if (error) { setAuthError(error.message); return; }
          if (!result.session) { setAuthError('Account created. Check your inbox to confirm your email, then return here to sign in.'); return; }
          await activateSupabaseUser(result.user, 'Account created and connected to Supabase.');
        } else {
          const { data: result, error } = await supabase.auth.signInWithPassword({ email, password: details.password });
          if (error) { setAuthError(error.message); return; }
          await activateSupabaseUser(result.user, `Signed in successfully. Welcome back, ${supabaseProfile(result.user).name.split(' ')[0]}.`);
        }
      } catch (error) { setAuthError(error.message || 'Supabase sign-in could not be completed. Check the project URL and publishable key.'); }
      return;
    }
    const accounts = readAccounts();
    if (authMode === 'Create account') {
      if (accounts.some((account) => account.email === email)) { setAuthError('An account already exists for this email. Please sign in.'); return; }
      if (!details.name.trim()) { setAuthError('Enter your name to create your study profile.'); return; }
      try {
        const account = { name: details.name.trim(), email, school: details.school.trim() || suggestSchoolFromEmail(email), program: details.program.trim(), year: details.year, passwordHash: await hashPassword(details.password) };
        localStorage.setItem('scholars-track-accounts', JSON.stringify([...accounts, account]));
        const profile = profileFromAccount(account);
        localStorage.setItem(`scholars-track-data:${profileStorageId({ email })}`, JSON.stringify(emptyStudyPlan));
        localStorage.setItem('scholars-track-session', email);
        setCurrentUser(profile); setData(emptyStudyPlan); setLoggedIn(true); go('Dashboard'); notify('Your personal study space is ready.');
      } catch { setAuthError('Account setup needs a secure browser context. Open this site on localhost or HTTPS and try again.'); }
      return;
    }
    try {
      const account = accounts.find((item) => item.email === email);
      if (!account || account.passwordHash !== await hashPassword(details.password)) { setAuthError('Email or password is incorrect.'); return; }
      const profile = profileFromAccount(account);
      localStorage.setItem('scholars-track-session', email);
      setCurrentUser(profile); setData(readDataFor(profile)); setLoggedIn(true); go('Dashboard'); notify(`Signed in successfully. Welcome back, ${profile.name.split(' ')[0]}.`, 'success');
    } catch { setAuthError('Sign in could not be completed in this browser. Please try again on localhost or HTTPS.'); }
  };
  const submitRecord = (e) => {
    e.preventDefault();
    if (modal === 'course') add('courses', { name: form.name, code: form.code, credits: Number(form.credits || 3), score: Number(form.score || 0) });
    if (modal === 'class') add('classes', { course: form.course, venue: form.venue, day: form.day, time: form.time });
    if (modal === 'assignment') add('assignments', { course: form.course, topic: form.topic, due: form.due, done: false });
    if (modal === 'exam') add('exams', { course: form.course, title: form.title, type: form.type, date: form.date, time: form.time });
    if (modal === 'score') {
      const earned = Number(form.earned), total = Number(form.total);
      const pct = total > 0 ? Math.round(earned / total * 100) : 0;
      setData((old) => ({ ...old, scores: [...old.scores, { id: Date.now(), course: form.course, title: form.title, earned, total, date: form.date }], courses: old.courses.map((course) => course.code.toLowerCase() === String(form.course).toLowerCase() ? { ...course, score: pct } : course) }));
      setModal(''); notify('Score saved and course progress updated.');
    }
  };

  const toggleAssignment = (id) => setData((old) => ({ ...old, assignments: old.assignments.map((a) => a.id === id ? { ...a, done: !a.done } : a) }));
  const analyzeGrade = () => {
    const target = Number(form.target ?? 70), earned = Number(form.earned ?? 20), test = Number(form.testTotal ?? 30), exam = Number(form.examTotal ?? 70);
    if (!test || !exam || earned > test || target < 0 || target > 100) { setGradeNeed({ error: 'Check the target and point totals. Your score must fit within the test total.' }); return; }
    const needed = Math.ceil((target * (test + exam) / 100) - earned);
    setGradeNeed({ needed, exam, target });
  };

  const assistantSubmit = (e) => {
    e.preventDefault();
    const prompt = assistantInput.trim();
    if (!prompt) return;
    const userMessage = { id: Date.now(), role: 'user', text: prompt };
    const reply = buildAssistantReply(prompt, assistantMode, studyField, data.courses, assistantMessages);
    setAssistantMessages((messages) => [...messages, userMessage, { id: Date.now() + 1, role: 'assistant', text: reply }]);
    setAssistantInput('');
  };

  const reminderCount = data.assignments.filter((a) => !a.done && daysUntil(a.due) <= 3 && daysUntil(a.due) >= 0).length + data.exams.filter((x) => daysUntil(x.date) <= 7 && daysUntil(x.date) >= 0).length;
  const displayName = currentUser?.name || 'Jamie Davis';
  const displaySchool = currentUser?.school || 'Riverside University';

  return <div className={`theme-root ${darkTheme ? 'theme-dark' : ''}`}>
    {!loggedIn && page === 'Landing' ? <Landing darkTheme={darkTheme} onToggleTheme={() => setDarkTheme((value) => !value)} onSignIn={() => { setAuthMode('Sign in'); go('Auth'); }} onSignUp={() => { setAuthMode('Create account'); go('Auth'); }} onDemo={() => { setLoggedIn(true); go('Dashboard'); }} /> : null}
    {!loggedIn && page === 'Auth' ? <Auth mode={authMode} setMode={(mode) => { setAuthError(''); setAuthMode(mode); }} onSubmit={submitAuth} onSocialAuth={beginSocialSignIn} error={authError} onBack={() => { setAuthError(''); go('Landing'); }} darkTheme={darkTheme} onToggleTheme={() => setDarkTheme((value) => !value)} /> : null}
    {loggedIn && <div className="app-shell">
      <aside className="sidebar"><a className="brand" href="#home" onClick={(e) => { e.preventDefault(); go('Dashboard'); }}><span className="brand-icon">S</span><span>Scholars<span className="brand-gold"> Track</span></span></a><div className="profile"><div className="profile-avatar">{initials(displayName)}</div><div><b>{displayName}</b><small>{currentUser?.program || displaySchool}</small></div><button className="profile-more" aria-label="Sign out" title="Sign out" onClick={signOut}>↗</button></div><span className="side-label">STUDY SPACE</span><nav className="side-nav">{nav.map(([icon,label]) => <button key={label} className={page === label ? 'selected' : ''} onClick={() => go(label)}><span>{icon}</span>{label}{label === 'Assignments' && reminderCount > 0 && <i className="nav-count">{reminderCount}</i>}</button>)}</nav><div className="sidebar-bottom"><div className="side-tip"><span>✦ YOUR DAILY NOTE</span><p>Small steps every day lead to remarkable results.</p><div className="tip-line" /></div><button className="side-help" onClick={() => notify('You are using the Scholars Track demo.')}>ⓘ Help & support</button></div></aside>
      <main className="workspace"><header className="topbar"><div><span className="breadcrumb">Workspace / </span><b>{page}</b></div><div className="top-right"><span className="today-label">{new Date().toLocaleDateString('en-US',{weekday:'long',month:'short',day:'numeric'})}</span>{supabaseConfigured && <span className={`cloud-status ${cloudSyncStatus}`} title="Supabase study-plan synchronization"><i />{cloudSyncStatus === 'synced' ? 'Cloud synced' : cloudSyncStatus === 'saving' || cloudSyncStatus === 'loading' ? 'Syncing' : cloudSyncStatus === 'error' ? 'Sync issue' : 'Supabase ready'}</span>}<button className="theme-toggle" onClick={() => setDarkTheme((value) => !value)} aria-label={`Switch to ${darkTheme ? 'light' : 'dark'} theme`} title={`Switch to ${darkTheme ? 'light' : 'dark'} theme`}><span>{darkTheme ? '☀' : '☾'}</span><small>{darkTheme ? 'Light' : 'Dark'}</small></button><button className="notification" onClick={() => notify(reminderCount ? `You have ${reminderCount} reminders coming up.` : 'You are all caught up.')}>♧{reminderCount > 0 && <i />}</button><div className="small-avatar">JD</div></div></header>
        {page === 'Dashboard' && <Dashboard data={data} cgpa={cgpa} onNavigate={go} onAdd={open} onToggle={toggleAssignment} currentUser={currentUser} />}
        {page === 'My Courses' && <Courses data={data} cgpa={cgpa} onAdd={() => open('course')} />}
        {page === 'Assignments' && <Assignments data={data} onAdd={() => open('assignment')} onToggle={toggleAssignment} />}
        {page === 'Tests & Exams' && <Exams data={data} onAdd={() => open('exam')} />}
        {page === 'Scores' && <Scores data={data} courses={data.courses} onAdd={() => open('score')} onAnalyze={() => { setGradeNeed(null); setModal('analysis'); }} />}
        {page === 'CGPA Tracker' && <Cgpa data={data} cgpa={cgpa} />}
        {page === 'Study Materials' && <StudyMaterials field={studyField} onFieldChange={changeStudyField} courses={data.courses} quizResults={data.quizResults || []} onFinishQuiz={saveQuizResult} />}
        {page === 'AI Assistant' && <Assistant mode={assistantMode} setMode={setAssistantMode} input={assistantInput} setInput={setAssistantInput} messages={assistantMessages} setMessages={setAssistantMessages} onSubmit={assistantSubmit} field={studyField} courses={data.courses} currentUser={currentUser} />}
      </main>
    </div>}
    {modal && <Modal title={modalTitle(modal)} onClose={() => setModal('')}>
      {['course','class','assignment','exam','score'].includes(modal) && <form className="form-stack" onSubmit={submitRecord}>
        {modal === 'course' && <><Field label="Course name" required value={form.name} onChange={(v) => update('name',v)} placeholder="e.g. Introduction to Biology" /><div className="form-row"><Field label="Course code" required value={form.code} onChange={(v) => update('code',v)} placeholder="BIO 101" /><Field label="Credit units" type="number" value={form.credits ?? 3} onChange={(v) => update('credits',v)} /></div><Field label="Current score (%)" type="number" value={form.score ?? 0} onChange={(v) => update('score',v)} /></>}
        {modal === 'class' && <><Field label="Course name" required value={form.course} onChange={(v) => update('course',v)} placeholder="Course name or code" /><Field label="Venue" required value={form.venue} onChange={(v) => update('venue',v)} placeholder="Building and room" /><div className="form-row"><Field label="Day" type="select" options={['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']} value={form.day} onChange={(v) => update('day',v)} /><Field label="Time" type="time" required value={form.time} onChange={(v) => update('time',v)} /></div></>}
        {modal === 'assignment' && <><Field label="Course" required value={form.course} onChange={(v) => update('course',v)} placeholder="e.g. BIO 101" /><Field label="Assignment topic" required value={form.topic} onChange={(v) => update('topic',v)} placeholder="What do you need to work on?" /><Field label="Due date" type="date" required value={form.due} onChange={(v) => update('due',v)} /></>}
        {modal === 'exam' && <><div className="form-row"><Field label="Course" required value={form.course} onChange={(v) => update('course',v)} placeholder="e.g. STA 210" /><Field label="Type" type="select" options={['Test','Exam']} value={form.type ?? 'Test'} onChange={(v) => update('type',v)} /></div><Field label="Title" required value={form.title} onChange={(v) => update('title',v)} placeholder="e.g. Midterm examination" /><div className="form-row"><Field label="Date" type="date" required value={form.date} onChange={(v) => update('date',v)} /><Field label="Time" type="time" value={form.time} onChange={(v) => update('time',v)} /></div></>}
        {modal === 'score' && <><div className="form-row"><Field label="Course" required value={form.course} onChange={(v) => update('course',v)} placeholder="e.g. PSY 101" /><Field label="Assessment" required value={form.title} onChange={(v) => update('title',v)} placeholder="e.g. Test 1" /></div><div className="form-row"><Field label="Score earned" type="number" required value={form.earned} onChange={(v) => update('earned',v)} /><Field label="Total points" type="number" required value={form.total} onChange={(v) => update('total',v)} /></div><Field label="Date" type="date" value={form.date} onChange={(v) => update('date',v)} /></>}
        <button className="btn btn-primary full" type="submit">Save to my tracker <span>→</span></button>
      </form>}
      {modal === 'analysis' && <div className="form-stack"><p className="modal-copy">See what score you need on your final exam to reach your target overall grade.</p><div className="form-row"><Field label="Target grade (%)" type="number" value={form.target ?? 70} onChange={(v) => update('target',v)} /><Field label="Test score" type="number" value={form.earned ?? 20} onChange={(v) => update('earned',v)} /></div><div className="form-row"><Field label="Test total points" type="number" value={form.testTotal ?? 30} onChange={(v) => update('testTotal',v)} /><Field label="Exam total points" type="number" value={form.examTotal ?? 70} onChange={(v) => update('examTotal',v)} /></div><button className="btn btn-primary full" onClick={analyzeGrade}>Analyze my progress <span>→</span></button>{gradeNeed && <div className="analysis-result">{gradeNeed.error || <><strong>{gradeNeed.needed}/{gradeNeed.exam}</strong><p>{gradeNeed.needed <= 0 ? 'You have already reached your target based on these scores.' : gradeNeed.needed > gradeNeed.exam ? 'That target is out of reach with these point totals. Aim for your best possible score.' : `You need at least ${gradeNeed.needed} out of ${gradeNeed.exam} on your exam to reach ${gradeNeed.target}%.`}</p></>}</div>}</div>}
    </Modal>}
    {toastText && <div className={`toast-message ${toastType}`} role="status" aria-live="polite"><span className="toast-check">✓</span><span>{toastText}</span></div>}
  </div>;
}

function Landing({ onSignIn, onSignUp, onDemo, darkTheme, onToggleTheme }) { const [activeImage, setActiveImage] = useState(0); const heroImages = ['/images/graduates-1.jpeg','/images/graduates-2.jpeg','/images/graduates-3.jpeg']; useEffect(() => { const timer = window.setInterval(() => setActiveImage((index) => (index + 1) % heroImages.length), 4500); return () => window.clearInterval(timer); }, []); return <div className="landing"><header className="landing-nav"><a className="brand" href="#top"><span className="brand-icon">S</span><span>Scholars<span className="brand-gold"> Track</span></span></a><nav><a href="#features">Features</a><a href="#how">How it works</a><a href="#about">About</a></nav><div><button className="theme-toggle" onClick={onToggleTheme} aria-label={`Switch to ${darkTheme ? 'light' : 'dark'} theme`}><span>{darkTheme?'☀':'☾'}</span><small>{darkTheme?'Light':'Dark'}</small></button><button className="btn btn-quiet" onClick={onSignIn}>Sign in</button><button className="btn btn-primary" onClick={onSignUp}>Get started <span>→</span></button></div></header><section className="hero" id="top"><div className="hero-copy"><div className="eyebrow"><i /> YOUR FUTURE, IN FOCUS</div><h1>Make every<br />study hour <em>count.</em></h1><p>One clear place for your classes, deadlines, grades, and next big goal. Study with confidence and see how far you can go.</p><div className="hero-actions"><button className="btn btn-primary btn-large" onClick={onSignUp}>Start your journey <span>→</span></button><button className="btn btn-outline btn-large" onClick={onDemo}>Explore the dashboard</button></div><div className="hero-proof"><div className="proof-avatars"><span>J</span><span>A</span><span>M</span></div><div><b>A smarter way to study</b><small>Built for your university journey</small></div><div className="proof-stars">★★★★★</div></div></div><div className="hero-visual"><div className="image-frame"><img key={activeImage} className="hero-slide" src={heroImages[activeImage]} alt="University graduates celebrating together" /><div className="image-overlay" /><div className="image-caption"><span>✦</span><div><b>Your next chapter starts here</b><small>Plan with purpose. Graduate with pride.</small></div></div><div className="carousel-dots" aria-label="Graduation photo carousel">{heroImages.map((image,index)=><button key={image} onClick={()=>setActiveImage(index)} className={activeImage===index?'current':''} aria-label={`Show graduation photo ${index+1}`} />)}</div></div><div className="floating-card float-grade"><span className="float-icon">↗</span><div><small>YOUR PROGRESS</small><b>On the right track</b></div><strong>+12%</strong></div><div className="floating-card float-cap">✦ <b>Dream it. Plan it. Do it.</b></div></div></section><div className="trust-strip"><span>YOUR STUDY LIFE, ORGANIZED</span><b>CLASSES</b><i>✦</i><b>ASSIGNMENTS</b><i>✦</i><b>EXAMS</b><i>✦</i><b>YOUR GOALS</b></div><section className="features-section" id="features"><div className="section-intro"><div className="eyebrow"><i /> EVERYTHING IN ONE PLACE</div><h2>Less scrambling.<br /><em>More becoming.</em></h2><p>Your university life moves fast. Scholars Track gives you the structure to stay ahead without losing sight of the bigger picture.</p></div><div className="feature-grid"><Feature icon="◷" title="Never miss a moment" text="Keep your class timetable, venues, assignments, tests, and exams together in one calm, clear schedule." /><Feature icon="▥" title="Know where you stand" text="Track your scores, understand what you need next, and stay connected to your grade goals." /><Feature icon="✧" title="Study with intention" text="Turn course outlines into practice prompts and get a helpful framework for working through tough questions." /></div></section><section className="how-section" id="how"><div className="how-image"><div className="how-photo" /><div className="how-badge"><b>01</b><span>Plan your week<br />with clarity</span></div></div><div><div className="eyebrow"><i /> A BETTER ROUTINE STARTS HERE</div><h2>Big goals are built<br />one <em>day at a time.</em></h2><p>See the week ahead, make room for focused study, and celebrate each milestone as it brings graduation closer.</p><div className="steps"><div><b>01</b><span><strong>Add your study life</strong><small>Courses, class times, and the deadlines that matter.</small></span></div><div><b>02</b><span><strong>Find your next step</strong><small>Know what needs attention and what can wait.</small></span></div><div><b>03</b><span><strong>See your progress grow</strong><small>Track results and keep your goals in reach.</small></span></div></div><button className="btn btn-primary" onClick={onSignUp}>Get started for free <span>→</span></button></div></section><section className="cta-section" id="about"><div><div className="eyebrow">YOUR NEXT CHAPTER IS YOURS</div><h2>Ready to feel more<br />in control?</h2><p>Make a plan that works for you, one course at a time.</p></div><button className="btn btn-gold btn-large" onClick={onSignUp}>Create your free account <span>→</span></button></section><footer className="landing-footer"><a className="brand" href="#top"><span className="brand-icon">S</span><span>Scholars<span className="brand-gold"> Track</span></span></a><span>Built for the journey. Made for what’s next.</span><small>© 2026 Scholars Track</small></footer></div>; }

function Auth({ mode, setMode, onSubmit, onSocialAuth, onBack, darkTheme, onToggleTheme, error }) {
  const [details, setDetails] = useState({ name: '', email: '', password: '', school: '', program: '', year: 'Year 1' });
  const [schoolWasSuggested, setSchoolWasSuggested] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const set = (key, value) => setDetails((old) => ({ ...old, [key]: value }));
  const updateEmail = (email) => {
    setDetails((old) => ({ ...old, email, ...(schoolWasSuggested || !old.school ? { school: suggestSchoolFromEmail(email) } : {}) }));
    setSchoolWasSuggested(Boolean(suggestSchoolFromEmail(email)));
  };
  return <div className="auth-page">
    <button className="auth-back" onClick={onBack}>← Back to home</button>
    <button className="theme-toggle auth-theme" onClick={onToggleTheme} aria-label={`Switch to ${darkTheme ? 'light' : 'dark'} theme`}><span>{darkTheme ? '☀' : '☾'}</span><small>{darkTheme ? 'Light' : 'Dark'}</small></button>
      <div className="auth-card">
      <a className="brand" href="#top"><span className="brand-icon">S</span><span>Scholars<span className="brand-gold"> Track</span></span></a>
      <div className="auth-welcome-chip"><span>✦</span> YOUR STUDY LIFE, IN FOCUS</div>
      <h1>{mode === 'Sign in' ? 'Welcome back.' : 'Start your journey.'}</h1>
      <p>{mode === 'Sign in' ? 'Pick up where you left off.' : 'Create your personal student study space.'}</p>
      <form onSubmit={(event) => onSubmit(event, details)} className="form-stack">
        {mode !== 'Sign in' && <>
          <Field label="Full name" required value={details.name} onChange={(value) => set('name', value)} placeholder="Your name" />
          <Field label="University email" type="email" required value={details.email} onChange={updateEmail} placeholder="you@university.edu" />
          <div className="form-row"><Field label="School / university" required value={details.school} onChange={(value) => { set('school', value); setSchoolWasSuggested(false); }} placeholder="Confirm or enter your school" /><Field label="Program / major" required value={details.program} onChange={(value) => set('program', value)} placeholder="e.g. Biology" /></div>
          <Field label="Year of study" type="select" options={['Year 1','Year 2','Year 3','Year 4','Year 5+','Graduate']} value={details.year} onChange={(value) => set('year', value)} />
          <small className="school-hint">We can suggest a school label from your email domain. Confirm it above; course offerings are not verified from the email alone.</small>
        </>}
        {mode === 'Sign in' && <Field label="University email" type="email" required value={details.email} onChange={(value) => set('email', value)} placeholder="you@university.edu" />}
        <label className="field password-field"><span>Password</span><div className="password-input-wrap"><input type={showPassword ? 'text' : 'password'} required autoComplete={mode === 'Sign in' ? 'current-password' : 'new-password'} value={details.password} onChange={(event) => set('password', event.target.value)} placeholder={mode === 'Sign in' ? 'Your password' : 'Choose a password'} /><button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword}>{showPassword ? 'Hide' : 'Show'}</button></div></label>
        {error && <div className="auth-error" role="alert">{error}</div>}
        <button className="btn btn-primary full btn-large" type="submit">{mode === 'Sign in' ? 'Sign in' : 'Create account'} <span>→</span></button>
      </form>
      <div className="auth-divider"><span>OR CONTINUE WITH</span></div>
      <div className="oauth-options">
        <button className="oauth-google" onClick={() => onSocialAuth('google')}><b className="google-mark">G</b> Google</button>
        <button onClick={() => onSocialAuth('facebook')}><b className="facebook-mark">f</b> Facebook</button>
        <button onClick={() => onSocialAuth('x')}><b className="x-mark">𝕏</b> X</button>
      </div>
      <div className="oauth-message">{supabaseConfigured ? 'Google, Facebook, and X/Twitter require matching providers enabled in Supabase Auth.' : 'Social sign-in requires provider credentials. Add Supabase settings to use Supabase Auth here.'}</div>
      <div className="auth-switch">{mode === 'Sign in' ? 'New to Scholars Track?' : 'Already have an account?'} <button onClick={() => {setShowPassword(false);setMode(mode === 'Sign in' ? 'Create account' : 'Sign in');}}>{mode === 'Sign in' ? 'Create an account' : 'Sign in'}</button></div>
      <small className="auth-note">{supabaseConfigured ? 'Supabase Auth secures your account. Study plans sync to your private database row.' : 'Demo accounts stay in this browser. Configure Supabase to enable cloud sign-in and sync.'}</small>
    </div>
    <div className="auth-aside" aria-hidden="true"><div className="auth-study-photo photo-one"/><div className="auth-study-photo photo-two"/><div className="auth-study-photo photo-three"/><div className="auth-photo-shade"/><div className="auth-aside-content"><span>✦ SCHOLARS TRACK</span><h2>Your goals deserve<br />a plan.</h2><p>Keep the small things organized, so you can focus on the big things ahead.</p><div className="auth-preview-card"><div className="auth-preview-top"><span>YOUR STUDY SPACE</span><b>THIS WEEK</b></div><div className="auth-preview-row"><i>◷</i><span><b>Stay on top of class</b><small>Timetable · reminders · venues</small></span><strong>01</strong></div><div className="auth-preview-row"><i>↗</i><span><b>See your progress</b><small>Scores · grade goals · CGPA</small></span><strong>02</strong></div><div className="auth-preview-bottom"><span><b>One clear plan.</b><small>More room to focus.</small></span><em>✦</em></div></div></div></div>
  </div>;
}

function Dashboard({ data, cgpa, onNavigate, onAdd, onToggle, currentUser }) {
  const avg = average(data.courses);
  const upcoming = [...data.exams].sort((a,b) => a.date.localeCompare(b.date)).slice(0,2);
  const firstName = currentUser?.name?.trim().split(/\s+/)[0] || 'Jamie';
  const nextExam = upcoming[0];
  const pending = data.assignments.filter((assignment) => !assignment.done);
  const strongestCourse = [...data.courses].sort((a,b)=>Number(b.score||0)-Number(a.score||0))[0];
  return <>
    <section className="dashboard-hero"><div className="dashboard-hero-copy"><span className="dashboard-live"><i/> YOUR SEMESTER AT A GLANCE</span><h1>Good morning, {firstName}.</h1><p>{currentUser?.program ? `${currentUser.program} · ` : ''}A clear plan for the week gives you more time to focus on the work that matters.</p><div className="dashboard-hero-actions"><button className="btn btn-gold" onClick={() => onAdd('assignment')}>＋ Plan an assignment</button><button className="dashboard-secondary" onClick={() => onNavigate('Study Materials')}>Open study library <span>→</span></button></div><div className="dashboard-hero-meta"><span><i>✓</i> {data.courses.length} active course{data.courses.length===1?'':'s'}</span><span><i>◷</i> {pending.length} pending assignment{pending.length===1?'':'s'}</span></div></div><div className="dashboard-focus"><div className="focus-topline"><span>NEXT UP</span><i>✦</i></div>{nextExam?<><div className="focus-date">{dayLabel(nextExam.date)} <b>· {daysUntil(nextExam.date)} days</b></div><h2>{nextExam.title}</h2><p>{nextExam.course} <span>·</span> {nextExam.type}</p><div className="focus-footer"><span>Make a little time to prepare</span><button onClick={()=>onNavigate('Tests & Exams')} aria-label="Open tests and exams">→</button></div></>:<><div className="focus-date">YOUR NEXT STUDY STEP</div><h2>{pending[0]?.topic || 'Start with one small goal'}</h2><p>{pending[0]?.course || 'Add a class, deadline, or test to plan your week.'}</p><div className="focus-footer"><span>{pending.length?`Due ${dayLabel(pending[0].due)}`:'Your plan starts here'}</span><button onClick={()=>pending.length?onNavigate('Assignments'):onAdd('assignment')} aria-label="Open next study step">→</button></div></>}</div><div className="dashboard-hero-orbit"/></section>
    <div className="metric-grid"><Metric icon="◒" label="Overall progress" value={`${avg}%`} detail={strongestCourse?`Top score: ${strongestCourse.code} · ${strongestCourse.score}%`:'Across your courses'} color="blue" /><Metric icon="▤" label="Active courses" value={data.courses.length} detail="This semester" color="gold" /><Metric icon="◷" label="Upcoming deadlines" value={pending.length} detail="Assignments to finish" color="rose" /><Metric icon="✦" label="Current CGPA" value={cgpa} detail="On a 5.0 scale" color="green" /></div>
    <div className="dashboard-grid"><section className="panel"><PanelTitle title="Your classes" link="My Courses" onClick={() => onNavigate('My Courses')} /><div className="class-list">{data.classes.slice(0,4).map(c=><div className="class-row" key={c.id}><div className="class-time"><b>{c.time}</b><small>{c.day.slice(0,3)}</small></div><div className="class-marker" /><div className="class-details"><b>{c.course}</b><small>{c.venue}</small></div><span className="class-day">{c.day}</span></div>)}{!data.classes.length && <Empty text="Add a class to see your timetable." />}</div><button className="inline-add" onClick={() => onAdd('class')}>＋ Add class to timetable</button></section><section className="panel"><PanelTitle title="Deadlines to keep in view" link="All assignments" onClick={() => onNavigate('Assignments')} /><div className="deadline-list">{pending.slice(0,4).map(a=><div className="deadline-row" key={a.id}><span className="deadline-mark">▤</span><div><b>{a.topic}</b><small>{a.course}</small></div><span className="deadline-date">{dayLabel(a.due)}</span></div>)}{!pending.length && <Empty text="You’re all caught up on assignments." />}</div></section><section className="panel"><PanelTitle title="Tests & exams" link="See calendar" onClick={() => onNavigate('Tests & Exams')} /><div className="exam-list">{upcoming.map(x=><div className="exam-row" key={x.id}><DateTile date={x.date}/><div><b>{x.title}</b><small>{x.course} · {x.type}</small></div><span>{daysUntil(x.date)}d</span></div>)}{!upcoming.length&&<Empty text="No tests or exams added yet." />}</div></section><section className="panel"><PanelTitle title="Recent scores" link="Score tracker" onClick={() => onNavigate('Scores')} /><div className="score-list">{data.scores.slice(-3).reverse().map(s=><div className="score-row" key={s.id}><div><b>{s.title}</b><small>{s.course}</small></div><strong>{s.earned}<small>/{s.total}</small></strong></div>)}{!data.scores.length&&<Empty text="Your recent scores will appear here." />}</div><button className="inline-add" onClick={() => onAdd('score')}>＋ Record a score</button></section></div>
  </>;
}

function Courses({ data, cgpa, onAdd }) { return <><PageHeading eyebrow="YOUR SEMESTER" title="My Courses" desc="Keep your courses and semester progress together." action={<button className="btn btn-primary" onClick={onAdd}>＋ Add course</button>} /><div className="metric-grid three"><Metric icon="▤" label="Enrolled courses" value={data.courses.length} detail="This semester" color="blue"/><Metric icon="◒" label="Semester CGPA" value={cgpa} detail="Weighted by credit units" color="gold"/><Metric icon="↗" label="Average score" value={`${average(data.courses)}%`} detail="Across all courses" color="green"/></div><section className="panel table-panel"><PanelTitle title="Course overview" /><p className="catalog-note">Course offerings are not automatically verified from an email domain. Add the courses on your current school timetable to build an accurate study plan.</p><div className="table-scroll"><table><thead><tr><th>COURSE</th><th>CREDIT UNITS</th><th>CURRENT SCORE</th><th>GRADE POINT</th><th>PROGRESS</th></tr></thead><tbody>{data.courses.length ? data.courses.map(c=><tr key={c.id}><td><b>{c.name}</b><small>{c.code}</small></td><td>{c.credits}</td><td>{c.score}%</td><td>{gradePoint(c.score).toFixed(1)}</td><td><Progress value={c.score}/></td></tr>) : <tr><td colSpan="5" className="catalog-empty">Your personal course list is empty. Use “Add course” to start with your real classes.</td></tr>}</tbody></table></div></section></>; }

function Assignments({ data, onAdd, onToggle }) { const pending = data.assignments.filter(a=>!a.done), completed=data.assignments.filter(a=>a.done); return <><PageHeading eyebrow="STAY AHEAD OF THE DEADLINES" title="Assignments" desc="Break the work into steps and keep each deadline in view." action={<button className="btn btn-primary" onClick={onAdd}>＋ Add assignment</button>} /><div className="metric-grid three"><Metric icon="☷" label="Pending" value={pending.length} detail="Still to complete" color="blue"/><Metric icon="◷" label="Due in 3 days" value={pending.filter(a=>daysUntil(a.due)<=3&&daysUntil(a.due)>=0).length} detail="Make a little time" color="rose"/><Metric icon="✓" label="Completed" value={completed.length} detail="Nice work" color="green"/></div><section className="panel table-panel"><PanelTitle title="Your assignment list" /><div className="assignment-list">{data.assignments.map(a=><div className={`assignment-card ${a.done?'is-done':''}`} key={a.id}><button className={`round-check ${a.done?'checked':''}`} onClick={()=>onToggle(a.id)} aria-label={a.done?'Mark as pending':'Mark complete'}>{a.done?'✓':''}</button><div className="assignment-main"><b>{a.topic}</b><small>{a.course}</small></div><div className="assignment-date"><small>DUE DATE</small><b>{dayLabel(a.due)}</b></div><span className={`status-tag ${a.done?'complete':daysUntil(a.due)<=2?'urgent':''}`}>{a.done?'Completed':daysUntil(a.due)<0?'Overdue':daysUntil(a.due)===0?'Due today':daysUntil(a.due)<=2?`${daysUntil(a.due)} days left`:'Upcoming'}</span></div>)}{!data.assignments.length&&<Empty text="Add your first assignment to get started."/>}</div></section></>; }

function Exams({ data, onAdd }) { return <><PageHeading eyebrow="PLAN AHEAD, FEEL PREPARED" title="Tests & Exams" desc="Know what’s coming and give yourself time to prepare." action={<button className="btn btn-primary" onClick={onAdd}>＋ Add test or exam</button>} /><div className="exam-calendar">{[...data.exams].sort((a,b)=>a.date.localeCompare(b.date)).map(x=><div className="panel exam-large" key={x.id}><DateTile date={x.date}/><div className="exam-large-main"><span className="status-tag">{x.type}</span><h3>{x.title}</h3><p>{x.course} · {x.time || 'Time not set'}</p></div><div className="exam-countdown"><b>{daysUntil(x.date)}</b><small>days to prepare</small></div></div>)}{!data.exams.length&&<section className="panel"><Empty text="Add a test or exam to plan your study time." /></section>}</div></>; }

function Scores({ data, onAdd, onAnalyze }) { return <><PageHeading eyebrow="EVERY RESULT TELLS YOU SOMETHING" title="Score Tracker" desc="Record assessments and turn results into a clear next step." action={<button className="btn btn-primary" onClick={onAdd}>＋ Record score</button>} /><div className="score-highlight"><div><span className="eyebrow">OVERALL COURSE AVERAGE</span><strong>{average(data.courses)}<small>%</small></strong><p>Every score is a chance to adjust your plan.</p></div><div className="highlight-mark">↗</div><button className="btn btn-gold" onClick={onAnalyze}>Analyze target grade <span>→</span></button></div><section className="panel table-panel"><PanelTitle title="Assessment history" /><div className="table-scroll"><table><thead><tr><th>ASSESSMENT</th><th>COURSE</th><th>DATE</th><th>SCORE</th><th>RESULT</th></tr></thead><tbody>{[...data.scores].reverse().map(s=><tr key={s.id}><td><b>{s.title}</b></td><td>{s.course}</td><td>{dayLabel(s.date)}</td><td>{s.earned}/{s.total}</td><td><span className="status-tag complete">{Math.round(s.earned/s.total*100)}%</span></td></tr>)}</tbody></table></div>{!data.scores.length&&<Empty text="Record a score to start tracking your progress."/>}</section></>; }

function Cgpa({ data, cgpa }) { const totalCredits = data.courses.reduce((n,c)=>n+Number(c.credits||0),0); return <><PageHeading eyebrow="YOUR PROGRESS, OVER TIME" title="CGPA Tracker" desc="See your weighted grade point average across your courses." /><div className="cgpa-banner"><div><span>SEMESTER CGPA</span><strong>{cgpa}<small> / 5.00</small></strong><p>Based on {totalCredits} credit units · Current semester</p></div><div className="cgpa-ring" style={{'--progress':`${Number(cgpa)/5*100}%`}}><div><b>{Math.round(Number(cgpa)/5*100)}%</b><small>of 5.00</small></div></div></div><section className="panel table-panel"><PanelTitle title="Course grade breakdown" /><div className="table-scroll"><table><thead><tr><th>COURSE</th><th>SCORE</th><th>GRADE</th><th>GRADE POINT</th><th>CREDIT UNITS</th><th>WEIGHTED POINTS</th></tr></thead><tbody>{data.courses.map(c=><tr key={c.id}><td><b>{c.name}</b><small>{c.code}</small></td><td>{c.score}%</td><td>{letterGrade(c.score)}</td><td>{gradePoint(c.score).toFixed(1)}</td><td>{c.credits}</td><td>{(gradePoint(c.score)*c.credits).toFixed(1)}</td></tr>)}</tbody></table></div><p className="grading-note">Using a 5.0 scale: 70–100 = A (5), 60–69 = B (4), 50–59 = C (3), 45–49 = D (2), 40–44 = E (1), below 40 = F (0). Adjust the scale to match your university.</p></section></>; }

function StudyMaterials({ field, onFieldChange, courses, quizResults, onFinishQuiz }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [revealed, setRevealed] = useState({});
  const [quizOpen, setQuizOpen] = useState(false);
  const library = studyLibraryFor(field, courses);
  const active = library.modules[Math.min(activeIndex, library.modules.length - 1)];
  const resources = freeResourcesFor(field);
  useEffect(() => { setActiveIndex(0); setRevealed({}); }, [field]);
  return <>
    <PageHeading eyebrow="A PERSONAL LIBRARY FOR YOUR MAJOR" title="Study Materials" desc="Field-based study guides, free textbooks, and timed CBT practice." action={<button className="btn btn-primary" onClick={() => setQuizOpen(true)}>Start CBT quiz <span>→</span></button>} />
    <section className="panel materials-field"><div><span className="eyebrow">YOUR FIELD OF STUDY</span><b>{library.name}</b><small>{library.intro}</small></div><label className="field"><span>Choose or type a field</span><input list="study-field-options" value={field} onChange={(event) => onFieldChange(event.target.value)} placeholder="Type your major or field" /><datalist id="study-field-options">{fieldLibraries.map((item) => <option key={item.name} value={item.name} />)}<option value="Computer Science"/><option value="Biology"/><option value="Business"/><option value="Mathematics"/><option value="Psychology"/><option value="Engineering"/><option value="Economics"/><option value="Law"/><option value="Chemistry"/><option value="Physics"/><option value="Education"/></datalist></label></section>
    <div className="materials-layout"><section className="panel materials-list"><PanelTitle title="Your study packs"/><p className="materials-intro">Choose a topic to review a concise guide, practice questions, and quick recall cards.</p>{library.modules.map((item,index)=><button key={`${item.title}-${index}`} className={`material-choice ${activeIndex===index?'active':''}`} onClick={()=>{setActiveIndex(index);setRevealed({});}}><span className="material-index">0{index+1}</span><span><b>{item.title}</b><small>Study guide · flashcards · practice</small></span><i>→</i></button>)}</section>
      <section className="panel material-content"><div className="material-kicker"><span>FIELD GUIDE</span><span>READY TO STUDY</span></div><h2>{active.title}</h2><p className="material-summary">{active.summary}</p><div className="study-method"><span>STUDY LOOP</span><p>Read the guide once · recall the key ideas without looking · answer a practice prompt · check your notes and correct gaps.</p></div><h3>Quick recall</h3><div className="flashcards">{active.cards.map(([question,answer],index)=><button className={`flashcard ${revealed[index]?'revealed':''}`} key={question} onClick={()=>setRevealed((old)=>({...old,[index]:!old[index]}))}><span>{revealed[index]?'ANSWER':'TAP TO REVEAL'}</span><b>{question}</b>{revealed[index]&&<small>{answer}</small>}</button>)}</div><h3>Practice questions</h3><ol className="practice-list">{active.practice.map((question,index)=><li key={question}><b>{question}</b><details><summary>Show a study hint</summary><p>Define the key terms first, then explain your reasoning step by step. Compare your answer with your official lecture notes and course outline.</p></details></li>)}</ol><div className="materials-disclaimer">These are starter materials. Match details and terminology to your instructor’s syllabus and assigned readings.</div></section></div>
    <p className="realtime-note">Field changes update this library immediately and are saved to your browser profile.</p>
    <section className="panel resource-panel"><div className="resource-heading"><div><span className="eyebrow">OPEN LEARNING LIBRARY</span><h2>Free books & course materials</h2><p>Curated starting points for {library.name}. Links open the publishers’ own sites.</p></div><span className="resource-badge">{resources.length} RESOURCES</span></div><div className="resource-grid">{resources.map(([title,provider,description,url])=><a className="resource-card" key={title} href={url} target="_blank" rel="noreferrer"><span className="resource-provider">{provider} <i>↗</i></span><b>{title}</b><small>{description}</small><span className="resource-link">Open free resource →</span></a>)}</div><p className="materials-disclaimer">Availability and licensing can vary by title. Check each publisher’s page for format and usage terms.</p></section>
    <section className="panel cbt-panel"><div className="cbt-copy"><span className="eyebrow">PRACTICE UNDER PRESSURE</span><h2>Computer-based quiz</h2><p>Answer questions drawn from your current field’s recall cards. The timed quiz scores your attempt and shows the correct answers afterward.</p><button className="btn btn-primary" onClick={() => setQuizOpen(true)}>Take a practice quiz <span>→</span></button></div><div className="cbt-stat"><strong>{quizResults.length}</strong><span>QUIZ ATTEMPTS</span>{quizResults.length>0&&<small>Latest: {quizResults[0].percent}% · {quizResults[0].date}</small>}</div></section>
    {quizResults.length>0&&<section className="panel quiz-history"><PanelTitle title="Recent CBT results"/><div className="quiz-history-list">{quizResults.slice(0,5).map(result=><div key={result.id}><span><b>{result.field}</b><small>{result.date} · {result.total} questions</small></span><strong className={result.percent>=70?'passed':''}>{result.score}/{result.total}<small> {result.percent}%</small></strong></div>)}</div></section>}
    {quizOpen&&<QuizRunner library={library} onClose={()=>setQuizOpen(false)} onFinish={onFinishQuiz}/>}
  </>;
}

function QuizRunner({ library, onClose, onFinish }) {
  const [questions, setQuestions] = useState(() => quizQuestionsFor(library).sort(()=>Math.random()-.5).slice(0,Math.min(8,quizQuestionsFor(library).length)));
  const [answers, setAnswers] = useState({});
  const [current, setCurrent] = useState(0);
  const [seconds, setSeconds] = useState(8*60);
  const [result, setResult] = useState(null);
  const finish = () => {
    if (result) return;
    const score=questions.reduce((sum,q,index)=>sum+(answers[index]===q.correctIndex?1:0),0);
    const attempt={id:Date.now(),field:library.name,score,total:questions.length,percent:Math.round(score/questions.length*100),date:new Date().toLocaleDateString()};
    setResult(attempt);onFinish(attempt);
  };
  useEffect(()=>{if(result)return;const timer=window.setInterval(()=>setSeconds((value)=>{if(value<=1){window.clearInterval(timer);return 0;}return value-1;}),1000);return()=>window.clearInterval(timer);},[result]);
  useEffect(()=>{if(seconds===0&&!result)finish();},[seconds,result]);
  const question=questions[current];
  return <div className="quiz-backdrop" role="presentation"><section className="quiz-dialog" role="dialog" aria-modal="true" aria-label="Computer-based quiz"><header className="quiz-header"><div><span className="eyebrow">{library.name.toUpperCase()} · CBT PRACTICE</span><h2>{result?'Quiz results':'Timed practice quiz'}</h2></div><button className="modal-close" onClick={onClose} aria-label="Close quiz">×</button></header>{!result?<><div className="quiz-progress"><span>QUESTION {current+1} OF {questions.length}</span><b className={seconds<60?'time-warning':''}>◷ {Math.floor(seconds/60)}:{String(seconds%60).padStart(2,'0')}</b></div><div className="quiz-track"><i style={{width:`${(current+1)/questions.length*100}%`}}/></div><div className="quiz-question"><small>{question.topic}</small><h3>{question.question}</h3><div className="quiz-options">{question.options.map((option,index)=><button key={`${option}-${index}`} className={answers[current]===index?'selected':''} onClick={()=>setAnswers((old)=>({...old,[current]:index}))}><span>{String.fromCharCode(65+index)}</span>{option}</button>)}</div></div><footer className="quiz-footer"><button className="btn btn-outline" disabled={current===0} onClick={()=>setCurrent((n)=>n-1)}>Previous</button><span>{Object.keys(answers).length} answered</span>{current<questions.length-1?<button className="btn btn-primary" onClick={()=>setCurrent((n)=>n+1)}>Next question →</button>:<button className="btn btn-gold" onClick={finish}>Submit quiz</button>}</footer></>:<><div className="quiz-score"><strong>{result.percent}%</strong><span>{result.score} correct out of {result.total}</span><p>{result.percent>=70?'Great work. Review any missed answers to strengthen recall.':'Keep practicing. Review these explanations, then try another attempt.'}</p></div><div className="quiz-review">{questions.map((q,index)=><article key={q.question}><div><b>{index+1}. {q.question}</b><span className={answers[index]===q.correctIndex?'correct':'incorrect'}>{answers[index]===q.correctIndex?'Correct':'Review'}</span></div><p>Answer: {q.answer}</p></article>)}</div><footer className="quiz-footer"><span>Attempt saved to your profile</span><button className="btn btn-primary" onClick={onClose}>Done</button></footer></>}</section></div>;
}

function Assistant({ mode, setMode, input, setInput, messages, setMessages, onSubmit, field, courses, currentUser }) {
  const endRef = useRef(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages]);
  const name = currentUser?.name?.trim().split(/\s+/)[0] || 'there';
  const topicNames = studyLibraryFor(field, courses).modules.map((module) => module.title);
  const suggested = mode === 'Explain a question'
    ? [`Explain ${topicNames[0]} simply`, `Give me an example from ${topicNames[1]}`, `Quiz me on ${topicNames[2]}`]
    : ['Create questions from my outline', 'Make a short-answer practice set', 'Help me revise one topic'];
  return <>
    <PageHeading eyebrow="YOUR PERSONAL STUDY SPACE" title="AI Study Assistant" desc="Ask a question, share what you’re stuck on, and keep the conversation going." />
    <div className="chat-layout">
      <section className="chat-panel">
        <header className="chat-header"><div className="chat-bot-avatar">✦</div><div className="chat-header-copy"><b>Study companion</b><small><i/> Ready to help you study</small></div><span className="chat-demo-tag">STUDY COACH DEMO</span><button className="chat-clear" onClick={()=>setMessages([{id:Date.now(),role:'assistant',text:`Hi ${name}! I’m your Scholars Track study coach. Ask me about a topic, a difficult question, or paste your outline and we’ll work through it together.`}])}>New chat <span>↻</span></button></header>
        <div className="chat-context"><span className="context-spark">✦</span><span>Personalized for <b>{field || 'your field of study'}</b></span>{courses.slice(0,2).map((course)=><i key={course.id}>{course.code || course.name}</i>)}</div>
        <div className="chat-mode-tabs"><button className={mode==='Explain a question'?'on':''} onClick={()=>setMode('Explain a question')}><span>✎</span> Ask & explain</button><button className={mode==='Generate practice'?'on':''} onClick={()=>setMode('Generate practice')}><span>▦</span> Practice from outline</button><small>{mode==='Explain a question'?'Ask about a topic or paste a question.':'Paste outline topics, separated by lines or commas.'}</small></div>
        <div className="chat-thread" aria-live="polite" aria-label="Study assistant conversation">{messages.map((message)=><article className={`chat-message ${message.role}`} key={message.id}><div className="message-avatar">{message.role==='assistant'?'✦':(name[0]||'S').toUpperCase()}</div><div className="message-content"><span>{message.role==='assistant'?'STUDY COMPANION':'YOU'}</span><p>{message.text}</p></div></article>)}<div ref={endRef}/></div>
        {messages.length<=1&&<div className="chat-suggestions"><span>TRY ASKING</span>{suggested.map((prompt)=><button key={prompt} onClick={()=>setInput(prompt)}>{prompt} <i>↗</i></button>)}</div>}
        <form className="chat-composer" onSubmit={onSubmit}><div className="composer-wrap"><textarea value={input} onChange={(event)=>setInput(event.target.value)} onKeyDown={(event)=>{if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();event.currentTarget.form.requestSubmit();}}} rows="2" placeholder={mode==='Explain a question'?'Ask a question or tell me what feels difficult…':'Paste your course outline or list the topics you need to practice…'} aria-label="Message your study assistant"/><div className="composer-footer"><span>Enter to send · Shift + Enter for a new line</span><button className="send-message" type="submit" disabled={!input.trim()} aria-label="Send message">↑</button></div></div></form>
        <div className="chat-disclaimer"><span>●</span> Guided study demo · Check answers against your lecture notes and course materials.</div>
      </section>
      <aside className="chat-side"><div className="chat-side-hero"><div className="chat-side-orbit">✦</div><span className="eyebrow">A STUDY PARTNER THAT LISTENS</span><h2>Let’s figure it<br/>out <em>together.</em></h2><p>Talk through a hard idea one step at a time, then test what you’ve learned.</p></div><div className="panel chat-side-card"><span className="eyebrow">WHAT WE CAN DO</span><div><i className="chat-side-icon purple">✎</i><span><b>Untangle a question</b><small>Break it into clear ideas</small></span></div><div><i className="chat-side-icon orange">▦</i><span><b>Practice actively</b><small>Turn outline topics into prompts</small></span></div><div><i className="chat-side-icon teal">↗</i><span><b>Keep the context</b><small>Continue the same conversation</small></span></div></div><div className="chat-field-card"><span>YOUR SELECTED FIELD</span><b>{field || 'Choose your field'}</b><small>{courses.length?`${courses.length} course${courses.length===1?'':'s'} in your study plan`:'Add courses to personalize your study space'}</small></div></aside>
    </div>
  </>;
}

function PageHeading({ eyebrow, title, desc, action }) { return <div className="page-heading"><div><div className="eyebrow"><i/>{eyebrow}</div><h1>{title}</h1><p>{desc}</p></div>{action}</div>; }
function Metric({ icon, label, value, detail, color }) { return <div className="metric-card"><div className={`metric-icon ${color}`}>{icon}</div><span>{label}</span><strong>{value}</strong><small>{detail}</small></div>; }
function PanelTitle({ title, link, onClick }) { return <div className="panel-title"><h2>{title}</h2>{link&&<button onClick={onClick}>{link} <span>→</span></button>}</div>; }
function DateTile({ date }) { const d = date ? new Date(`${date}T12:00:00`) : new Date(); return <div className="date-tile"><small>{d.toLocaleDateString('en-US',{month:'short'}).toUpperCase()}</small><b>{d.getDate()}</b><small>{d.toLocaleDateString('en-US',{weekday:'short'}).toUpperCase()}</small></div>; }
function Progress({ value }) { return <div className="table-progress"><i style={{'--progress':`${value}%`}}/><span>{value}%</span></div>; }
function Empty({ text }) { return <div className="empty-state">{text}</div>; }
function Feature({ icon, title, text }) { return <article className="feature-card"><div className="feature-icon">{icon}</div><h3>{title}</h3><p>{text}</p></article>; }
function Field({ label, value, onChange, type='text', placeholder='', required=false, options=[] }) { const controlled = onChange ? { value: value ?? '', onChange: e => onChange(e.target.value) } : {}; return <label className="field"><span>{label}</span>{type==='select'?<select required={required} {...(onChange ? { value: value ?? options[0], onChange: e => onChange(e.target.value) } : {})}>{options.map(o=><option key={o}>{o}</option>)}</select>:<input type={type} required={required} placeholder={placeholder} {...controlled} />}</label>; }
function Modal({ title, onClose, children }) { return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><section className="modal-card" role="dialog" aria-modal="true"><div className="modal-title"><div><span className="eyebrow">SCHOLARS TRACK</span><h2>{title}</h2></div><button className="modal-close" onClick={onClose} aria-label="Close">×</button></div>{children}</section></div>; }
function modalTitle(name) { return ({course:'Add a course',class:'Add a class',assignment:'Add an assignment',exam:'Add a test or exam',score:'Record a score',analysis:'Your grade goal'})[name] || name; }
function letterGrade(score) { return score>=70?'A':score>=60?'B':score>=50?'C':score>=45?'D':score>=40?'E':'F'; }
