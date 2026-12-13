/* ==========================================================================
   Behaviorally-Aligned Checklist Quizzes (12 Items x 5 Questions = 60 Qs)
   Aligned with IPST / สสวท. Computing Science M.4 (ว 4.2 ม.4/1) & Bloom's Taxonomy
   Bilingual (TH / EN)
   ========================================================================== */

window.CHECKLIST_QUIZZES = {
  /* ========================================================================
     UNIT 1: COMPUTATIONAL THINKING (20 Questions)
     ======================================================================== */
  "u1-c1": {
    behavior: { th: "ระดับความเข้าใจ (Understand)", en: "Understand" },
    questions: [
      {
        q: {
          th: "1. ข้อใดให้ความหมายของ 'แนวคิดเชิงคำนวณ (Computational Thinking)' ได้ถูกต้องที่สุด?",
          en: "1. Which statement best defines 'Computational Thinking'?"
        },
        options: {
          th: [
            "กระบวนการวิเคราะห์ปัญหาอย่างเป็นระบบเพื่อหาแนวทางแก้ปัญหาที่ปฏิบัติได้จริงเป็นขั้นตอน",
            "การฝึกคิดเลขในใจให้รวดเร็วเท่ากับซีพียูของคอมพิวเตอร์",
            "การท่องจำคำสั่งภาษาโปรแกรมคอมพิวเตอร์ให้ได้มากที่สุด",
            "การประกอบและซ่อมบำรุงอุปกรณ์ฮาร์ดแวร์คอมพิวเตอร์"
          ],
          en: [
            "A systematic problem-analysis process to formulate actionable step-by-step solutions",
            "Training the human brain to calculate as fast as a CPU",
            "Memorizing as many programming language commands as possible",
            "Assembling and repairing computer hardware"
          ]
        },
        answer: 0,
        explain: {
          th: "แนวคิดเชิงคำนวณคือกระบวนการวิเคราะห์ปัญหาเพื่อให้ได้ขั้นตอนการแก้ปัญหาที่ชัดเจน ปฏิบัติได้ทั้งโดยมนุษย์หรือคอมพิวเตอร์",
          en: "Computational thinking is a systematic process for formulating clear, step-by-step solutions executable by humans or computers."
        }
      },
      {
        q: {
          th: "2. เหตุใดแนวคิดเชิงคำนวณจึงสามารถนำไปประยุกต์ใช้ได้กับทุกวิชา ไม่ใช่เฉพาะวิชาคอมพิวเตอร์?",
          en: "2. Why can Computational Thinking be applied across all subjects, not just computer science?"
        },
        options: {
          th: [
            "เพราะทุกวิชาต้องใช้เครื่องคอมพิวเตอร์ในการสอบ",
            "เพราะเป็นทักษะการจัดระบบความคิดและแตกปัญหาให้แก้ไขได้ง่าย ซึ่งจำเป็นต่อการเรียนรู้ทุกศาสตร์",
            "เพราะทุกวิชาต้องเขียนโค้ดภาษา Python",
            "เพราะใช้เฉพาะในการวาดกราฟทางคณิตศาสตร์"
          ],
          en: [
            "Because every subject uses computers for exams",
            "Because it is a universal skill for structuring and solving complex problems in any field",
            "Because every subject requires coding in Python",
            "Because it is only used for plotting math graphs"
          ]
        },
        answer: 1,
        explain: {
          th: "ทุกศาสตร์มีปัญหาที่ซับซ้อน การแตกปัญหา หารูปแบบ คัดกรองสาระสำคัญ และวางขั้นตอน จึงช่วยให้เรียนรู้และแก้โจทย์ได้ทุกวิชา",
          en: "Every field involves complex problems; decomposing, recognizing patterns, abstracting, and designing steps helps in any discipline."
        }
      },
      {
        q: {
          th: "3. ข้อใดคือ 'ความเข้าใจผิด' เกี่ยวกับแนวคิดเชิงคำนวณ?",
          en: "3. Which of the following is a MISCONCEPTION about Computational Thinking?"
        },
        options: {
          th: [
            "สามารถใช้แก้ปัญหาในชีวิตประจำวันได้โดยไม่ต้องมีคอมพิวเตอร์",
            "ช่วยลดความซับซ้อนของงานขนาดใหญ่ให้จัดการได้ง่ายขึ้น",
            "ต้องเขียนโปรแกรมเป็นก่อนจึงจะเริ่มฝึกแนวคิดเชิงคำนวณได้",
            "เป็นพื้นฐานสำคัญในการออกแบบอัลกอริทึมและโครงงาน"
          ],
          en: [
            "It can be used in daily life without a computer",
            "It helps simplify large, complex tasks",
            "You must know how to code before practicing computational thinking",
            "It is a foundation for algorithm and project design"
          ]
        },
        answer: 2,
        explain: {
          th: "ไม่จำเป็นต้องเขียนโปรแกรมเป็นก่อน แนวคิดเชิงคำนวณเป็นทักษะการคิดที่ฝึกได้ผ่านโจทย์ในชีวิตประจำวัน",
          en: "Coding is not a prerequisite; computational thinking can be practiced through everyday problem solving."
        }
      },
      {
        q: {
          th: "4. ตัวอย่างใดแสดงถึงการนำแนวคิดเชิงคำนวณไปใช้ในวิชาคหกรรม/การทำอาหารได้ชัดเจนที่สุด?",
          en: "4. Which example best shows Computational Thinking applied to cooking?"
        },
        options: {
          th: [
            "การซื้ออาหารสำเร็จรูปมารับประทานแทนการทำเอง",
            "การแบ่งขั้นตอนเตรียมวัตถุดิบ ปรุง และจัดจาน พร้อมกำหนดลำดับเวลาให้เสร็จพร้อมกัน",
            "การชิมอาหารโดยไม่ดูสูตร",
            "การเลือกซื้อจานชามที่มีลวดลายสวยงาม"
          ],
          en: [
            "Buying ready-made meals instead of cooking",
            "Splitting prep, cooking, and plating into sequenced steps timed to finish together",
            "Tasting food without checking a recipe",
            "Choosing decorative plates"
          ]
        },
        answer: 1,
        explain: {
          th: "การแบ่งงานและจัดลำดับเวลาอย่างเป็นระบบคือการใช้ Decomposition และ Algorithm Design ในชีวิตจริง",
          en: "Breaking tasks down and sequencing them systematically applies Decomposition and Algorithm Design."
        }
      },
      {
        q: {
          th: "5. ผลลัพธ์สุดท้ายที่คาดหวังจากการใช้กระบวนการแนวคิดเชิงคำนวณคือข้อใด?",
          en: "5. What is the ultimate goal of applying Computational Thinking?"
        },
        options: {
          th: [
            "ได้แนวทางแก้ปัญหาที่เป็นขั้นตอน ชัดเจน และนำไปปฏิบัติได้จริงอย่างมีประสิทธิภาพ",
            "ได้เอกสารรายงานที่มีจำนวนหน้ามากที่สุด",
            "ได้ปัญหาใหม่ที่ซับซ้อนกว่าเดิม",
            "ไม่ต้องตรวจสอบความถูกต้องของคำตอบ"
          ],
          en: [
            "An efficient, clear, step-by-step solution that can be reliably executed",
            "A report with the largest number of pages",
            "A more complex problem than before",
            "Skipping solution verification"
          ]
        },
        answer: 0,
        explain: {
          th: "เป้าหมายของแนวคิดเชิงคำนวณคือการได้วิธีแก้ปัญหาที่เป็นระบบ ชัดเจน และใช้งานได้จริง",
          en: "The goal is a clear, systematic, and practical solution."
        }
      }
    ]
  },

  "u1-c2": {
    behavior: { th: "ระดับการวิเคราะห์ (Analyze)", en: "Analyze" },
    questions: [
      {
        q: {
          th: "1. การแยกงานจัดทำหนังสือรุ่นออกเป็นฝ่ายถ่ายภาพ ฝ่ายออกแบบรูปเล่ม ฝ่ายพิสูจน์อักษร และฝ่ายจัดพิมพ์ คือองค์ประกอบใด?",
          en: "1. Dividing yearbook production into photography, layout, proofreading, and printing teams represents:"
        },
        options: {
          th: ["Decomposition", "Pattern Recognition", "Abstraction", "Algorithm Design"],
          en: ["Decomposition", "Pattern Recognition", "Abstraction", "Algorithm Design"]
        },
        answer: 0,
        explain: {
          th: "การแตกงานใหญ่เป็นงานย่อยๆ ที่รับผิดชอบแยกกันได้คือ Decomposition",
          en: "Splitting a big project into smaller manageable sub-tasks is Decomposition."
        }
      },
      {
        q: {
          th: "2. ครูสังเกตว่านักเรียนมักทำโจทย์เรื่องลูป (Loop) ผิดซ้ำๆ ในจุดเงื่อนไขสิ้นสุด จึงสร้างแบบฝึกหัดเน้นจุดนี้โดยเฉพาะ ข้อนี้ตรงกับองค์ประกอบใด?",
          en: "2. A teacher notices students repeatedly make errors on loop termination conditions and creates targeted practice. Which pillar is this?"
        },
        options: {
          th: ["Decomposition", "Pattern Recognition", "Abstraction", "Algorithm Design"],
          en: ["Decomposition", "Pattern Recognition", "Abstraction", "Algorithm Design"]
        },
        answer: 1,
        explain: {
          th: "การสังเกตพบข้อผิดพลาดหรือแนวโน้มที่เกิดซ้ำๆ คือ Pattern Recognition",
          en: "Spotting recurring trends or repeated errors is Pattern Recognition."
        }
      },
      {
        q: {
          th: "3. ในการออกแบบแอปจองคิวห้องพยาบาล นักเรียนเลือกเก็บเฉพาะ 'รหัสนักเรียน อาการเบื้องต้น และเวลาที่เข้าพบ' โดยไม่เก็บสีเสื้อหรือชื่อสัตว์เลี้ยง ข้อนี้คือองค์ประกอบใด?",
          en: "3. For a school nurse queue app, a student stores only 'Student ID, symptom, and arrival time' while ignoring shirt color or pet name. Which pillar is this?"
        },
        options: {
          th: ["Decomposition", "Pattern Recognition", "Abstraction", "Algorithm Design"],
          en: ["Decomposition", "Pattern Recognition", "Abstraction", "Algorithm Design"]
        },
        answer: 2,
        explain: {
          th: "การคัดเลือกเฉพาะข้อมูลที่จำเป็นต่อระบบและตัดสิ่งที่ไม่เกี่ยวข้องออกคือ Abstraction",
          en: "Selecting only essential data and ignoring irrelevant details is Abstraction."
        }
      },
      {
        q: {
          th: "4. การเขียนคู่มือลำดับขั้นตอนการยืม-คืนหนังสือห้องสมุดทีละขั้นตั้งแต่สแกนบัตรจนถึงออกใบเสร็จ คือองค์ประกอบใด?",
          en: "4. Writing an exact step-by-step library book checkout guide from scanning the card to printing the receipt is:"
        },
        options: {
          th: ["Decomposition", "Pattern Recognition", "Abstraction", "Algorithm Design"],
          en: ["Decomposition", "Pattern Recognition", "Abstraction", "Algorithm Design"]
        },
        answer: 3,
        explain: {
          th: "การกำหนดลำดับขั้นตอนที่ชัดเจนไม่กำกวมเพื่อให้ทำตามได้ทุกครั้งคือ Algorithm Design",
          en: "Defining a clear, repeatable sequence of steps is Algorithm Design."
        }
      },
      {
        q: {
          th: "5. ข้อใดจับคู่ 'องค์ประกอบ' กับ 'คำถามนำทาง' ไม่ถูกต้อง?",
          en: "5. Which pair of 'Pillar' and 'Guiding Question' is INCORRECT?"
        },
        options: {
          th: [
            "Decomposition — ปัญหานี้แบ่งออกเป็นส่วนย่อยอะไรได้บ้าง?",
            "Pattern Recognition — มีส่วนใดที่คล้ายกันหรือเกิดซ้ำกันบ้าง?",
            "Abstraction — รายละเอียดใดที่จำเป็น และส่วนใดตัดออกได้?",
            "Algorithm Design — ควรตัดข้อมูลที่ไม่จำเป็นส่วนใดทิ้ง?"
          ],
          en: [
            "Decomposition — How can we split this into smaller parts?",
            "Pattern Recognition — What similarities or recurring trends exist?",
            "Abstraction — What details are essential and what can be ignored?",
            "Algorithm Design — Which irrelevant details should be removed?"
          ]
        },
        answer: 3,
        explain: {
          th: "คำถาม 'รายละเอียดใดควรตัดทิ้ง' เป็นของ Abstraction ส่วน Algorithm Design จะถามว่า 'มีลำดับขั้นตอนอย่างไรเพื่อให้ได้คำตอบ'",
          en: "Removing irrelevant details belongs to Abstraction; Algorithm Design asks 'What exact sequence of steps solves the problem?'"
        }
      }
    ]
  },

  "u1-c3": {
    behavior: { th: "ระดับการนำไปใช้และประเมินค่า (Apply & Evaluate)", en: "Apply & Evaluate" },
    questions: [
      {
        q: {
          th: "1. หากต้องการคำนวณ 'ค่าโดยสารรถประจำทางตามระยะทาง' ข้อมูลใดที่จำเป็นต้องคงไว้ตามหลัก Abstraction?",
          en: "1. To calculate bus fare based on distance using Abstraction, which data MUST be kept?"
        },
        options: {
          th: [
            "จุดขึ้นรถ จุดลงรถ และอัตราค่าโดยสารตามระยะทาง",
            "สีของรถประจำทางและชื่อคนขับ",
            "จำนวนหน้าต่างและยี่ห้อยางรถยนต์",
            "สภาพอากาศและชื่อเพลงที่เปิดบนรถ"
          ],
          en: [
            "Boarding stop, destination stop, and distance-based fare rate",
            "Bus color and driver's name",
            "Number of windows and tire brand",
            "Weather and music played on the bus"
          ]
        },
        answer: 0,
        explain: {
          th: "การคิดค่าโดยสารตามระยะทางต้องการเฉพาะจุดเริ่มต้น จุดปลายทาง และอัตราค่าโดยสารเท่านั้น",
          en: "Distance-based fare calculation only requires origin, destination, and fare rate."
        }
      },
      {
        q: {
          th: "2. ทำไม 'ไอคอนรูปถังขยะ' บนหน้าจอคอมพิวเตอร์จึงถือเป็นตัวอย่างที่ดีของ Abstraction?",
          en: "2. Why is a 'Recycle Bin icon' on a computer desktop a good example of Abstraction?"
        },
        options: {
          th: [
            "เพราะช่วยให้ผู้ใช้เข้าใจฟังก์ชันการลบไฟล์ได้ทันทีโดยไม่ต้องรู้กลไกการจัดการบิตในฮาร์ดดิสก์",
            "เพราะใช้พื้นที่หน่วยความจำมากที่สุด",
            "เพราะแสดงโค้ดภาษาเครื่องทั้งหมดให้ผู้ใช้เห็น",
            "เพราะไม่สามารถลบไฟล์ได้จริง"
          ],
          en: [
            "It lets users understand file deletion without needing to see low-level disk bit management",
            "It uses the most memory",
            "It displays raw machine code to users",
            "It does not actually delete files"
          ]
        },
        answer: 0,
        explain: {
          th: "Abstraction ช่วยซ่อนความซับซ้อนเบื้องหลังและแสดงเฉพาะสิ่งที่จำเป็นต่อการใช้งาน",
          en: "Abstraction hides underlying complexity and presents only what the user needs."
        }
      },
      {
        q: {
          th: "3. หากนักเรียนกำลังสร้างแบบจำลองคำนวณ 'พื้นที่สนามฟุตบอลเพื่อซื้อหญ้าปู' ข้อมูลใดควรตัดออก?",
          en: "3. When modeling a football field to buy grass turf, which detail should be filtered out?"
        },
        options: {
          th: [
            "ความกว้างของสนาม",
            "ความยาวของสนาม",
            "ราคาหญ้าต่อตารางเมตร",
            "ชื่อทีมฟุตบอลที่ชนะการแข่งขันปีที่แล้ว"
          ],
          en: [
            "Width of the field",
            "Length of the field",
            "Price of turf per square meter",
            "Name of last year's winning team"
          ]
        },
        answer: 3,
        explain: {
          th: "ชื่อทีมที่ชนะไม่มีผลต่อการคำนวณพื้นที่และงบประมาณซื้อหญ้า จึงควรตัดออก",
          en: "The winning team's name has no effect on area or turf cost and should be ignored."
        }
      },
      {
        q: {
          th: "4. แผนผังหนีไฟในอาคารเรียนใช้หลัก Abstraction อย่างไร?",
          en: "4. How does a school fire escape map apply Abstraction?"
        },
        options: {
          th: [
            "แสดงเฉพาะตำแหน่งปัจจุบัน ทางเดิน และทางออกฉุกเฉิน โดยตัดรายละเอียดโต๊ะเก้าอี้หรือของตกแต่งออก",
            "ถ่ายภาพทุกมุมของห้องเรียนแบบ 3 มิติพร้อมเฟอร์นิเจอร์ทุกชิ้น",
            "เขียนบรรยายประวัติการก่อสร้างอาคารเรียนอย่างละเอียด",
            "แสดงรายชื่อนักเรียนทุกคนในแต่ละชั้น"
          ],
          en: [
            "Shows only current location, corridors, and exits while omitting desks and decorations",
            "Includes 3D photos of every piece of furniture",
            "Describes the building's construction history",
            "Lists every student's name on each floor"
          ]
        },
        answer: 0,
        explain: {
          th: "ในภาวะฉุกเฉินผู้ใช้ต้องเห็นเส้นทางหนีไฟและทางออกอย่างชัดเจนที่สุด การตัดรายละเอียดปลีกย่อยออกช่วยให้ตัดสินใจได้เร็วขึ้น",
          en: "In emergencies, showing only corridors and exits eliminates clutter so people can evacuate quickly."
        }
      },
      {
        q: {
          th: "5. หากใช้ Abstraction 'มากเกินไป' จนตัดข้อมูลสำคัญออกด้วย จะเกิดผลเสียอย่างไร?",
          en: "5. What happens if you over-apply Abstraction and remove essential information?"
        },
        options: {
          th: [
            "แบบจำลองหรือวิธีแก้ปัญหาจะไม่สมบูรณ์และอาจได้คำตอบที่ผิดพลาด",
            "โปรแกรมจะทำงานถูกต้อง 100% เสมอ",
            "ทำให้ได้รายละเอียดครบถ้วนเกินความจำเป็น",
            "ไม่มีผลกระทบใดๆ ต่อผลลัพธ์"
          ],
          en: [
            "The model or solution becomes incomplete and may produce wrong results",
            "The program is guaranteed to be 100% accurate",
            "It adds too many unnecessary details",
            "It has no impact on the result"
          ]
        },
        answer: 0,
        explain: {
          th: "Abstraction ที่ดีต้องสมดุล: ตัดเฉพาะสิ่งที่ไม่จำเป็น แต่ต้องคงตัวแปรสำคัญที่ส่งผลต่อคำตอบไว้ครบถ้วน",
          en: "Good abstraction balances simplicity with completeness—removing key variables leads to inaccurate outcomes."
        }
      }
    ]
  },

  "u1-c4": {
    behavior: { th: "ระดับการนำไปใช้และวิเคราะห์ (Apply & Analyze)", en: "Apply & Analyze" },
    questions: [
      {
        q: {
          th: "1. โจทย์: 'ลดปัญหาแถวรอซื้ออาหารยาวในโรงอาหารช่วงพักเที่ยง' การแตกปัญหาย่อย (Decomposition) ข้อใดเหมาะสมที่สุด?",
          en: "1. Problem: 'Reduce long cafeteria lunch queues.' Which Decomposition is most effective?"
        },
        options: {
          th: [
            "แบ่งเป็น: (1) ระบบสั่งอาหารล่วงหน้า (2) การจัดช่องทางเดิน/รับอาหาร (3) ระบบชำระเงินที่รวดเร็ว",
            "สั่งห้ามนักเรียนลงมารับประทานอาหารกลางวัน",
            "เขียนเรียงความเรื่องประโยชน์ของอาหาร 5 หมู่",
            "เปลี่ยนสีผนังโรงอาหารใหม่ทั้งหมด"
          ],
          en: [
            "Split into: (1) Pre-ordering system, (2) Pickup lane flow, (3) Faster payment method",
            "Ban students from eating lunch",
            "Write an essay on the 5 food groups",
            "Repaint all cafeteria walls"
          ]
        },
        answer: 0,
        explain: {
          th: "การแตกปัญหาตามคอขวดจริง (การสั่ง การรับ และการจ่ายเงิน) ช่วยให้แก้ปัญหาได้ตรงจุดและวัดผลได้",
          en: "Breaking the problem along real bottlenecks (ordering, pickup, payment) enables targeted solutions."
        }
      },
      {
        q: {
          th: "2. ข้อใดเป็นขั้นตอนอัลกอริทึมที่ 'ชัดเจน ไม่กำกวม' มากที่สุด?",
          en: "2. Which algorithm instruction is the clearest and least ambiguous?"
        },
        options: {
          th: [
            "ใส่เกลือลงไปนิดหน่อยตามความรู้สึก",
            "ตักเกลือ 1 ช้อนชา ใส่หม้อแล้วคนให้ละลายเป็นเวลา 10 วินาที",
            "ทำให้อาหารอร่อยขึ้น",
            "รอสักพักหนึ่งแล้วค่อยปิดไฟ"
          ],
          en: [
            "Add a little salt by feeling",
            "Add 1 teaspoon of salt into the pot and stir for 10 seconds",
            "Make the food tastier",
            "Wait a while then turn off the heat"
          ]
        },
        answer: 1,
        explain: {
          th: "ขั้นตอนที่ดีต้องระบุปริมาณและเวลาที่วัดผลได้ชัดเจน ทุกคนทำตามแล้วได้ผลเหมือนกัน",
          en: "Clear instructions specify exact measurable quantities and durations so anyone gets the same result."
        }
      },
      {
        q: {
          th: "3. ในกรณีศึกษาการวางแผนเดินทางไปโรงเรียน หากวันอังคารฝนตกหนัก ควรออกจากบ้านเวลาใดตามอัลกอริทึมบนเว็บไซต์?",
          en: "3. Based on the commute case study on this site, if it rains heavily on Tuesday, when should you leave home?"
        },
        options: {
          th: ["06:30 น.", "06:50 น.", "07:15 น.", "07:30 น."],
          en: ["06:30", "06:50", "07:15", "07:30"]
        },
        answer: 0,
        explain: {
          th: "เงื่อนไขคือ 'ถ้าวันจันทร์ หรือ ฝนตก ให้ออกจากบ้าน 06:30 น.' เนื่องจากวันอังคารฝนตกจึงเข้าเงื่อนไขจริงและต้องออก 06:30 น.",
          en: "The rule is 'If Monday OR raining, leave at 06:30.' Since it is raining, the condition is true → 06:30."
        }
      },
      {
        q: {
          th: "4. เมื่อแตกปัญหาใหญ่เป็นปัญหาย่อยแล้ว ขั้นตอนถัดไปที่ควรทำเพื่อให้แก้ปัญหาได้ครบถ้วนคือข้อใด?",
          en: "4. After decomposing a large problem into sub-problems, what should you do next?"
        },
        options: {
          th: [
            "วิเคราะห์รูปแบบและออกแบบวิธีแก้ทีละปัญหาย่อย แล้วนำมารวมกันเป็นภาพใหญ่",
            "เลือกทำเฉพาะปัญหาย่อยที่ง่ายที่สุดแล้วทิ้งส่วนอื่น",
            "ไม่ต้องเรียงลำดับการทำงาน",
            "ลบปัญหาย่อยทั้งหมดทิ้ง"
          ],
          en: [
            "Analyze patterns, solve each sub-problem, and integrate them into the full solution",
            "Solve only the easiest sub-problem and ignore the rest",
            "Ignore task dependencies and order",
            "Discard all sub-problems"
          ]
        },
        answer: 0,
        explain: {
          th: "หลังแตกปัญหาย่อย ต้องออกแบบวิธีแก้แต่ละส่วนและเชื่อมโยงกลับเป็นระบบที่สมบูรณ์",
          en: "Each sub-problem must be solved and then integrated back into the complete solution."
        }
      },
      {
        q: {
          th: "5. นักเรียนต้องการจัดระบบส่งการบ้านออนไลน์ให้เพื่อนในห้อง ปัญหาย่อยใดที่ 'ไม่จำเป็น' สำหรับระบบนี้?",
          en: "5. A student designs an online homework submission system for class. Which sub-problem is UNNECESSARY?"
        },
        options: {
          th: [
            "การตั้งชื่อไฟล์และรหัสนักเรียนให้เป็นมาตรฐาน",
            "การตรวจสอบกำหนดส่ง (Deadline)",
            "การบันทึกสถานะส่งแล้ว/ยังไม่ส่ง",
            "การคำนวณความสูงของอาคารเรียน"
          ],
          en: [
            "Standardizing filenames and student IDs",
            "Checking submission deadlines",
            "Tracking submitted vs missing status",
            "Calculating the height of the school building"
          ]
        },
        answer: 3,
        explain: {
          th: "ความสูงของอาคารเรียนไม่เกี่ยวข้องกับระบบส่งการบ้าน จึงไม่ควรนำมารวมในขอบเขตปัญหาย่อย",
          en: "Building height is unrelated to homework submission and does not belong in the problem scope."
        }
      }
    ]
  },

  /* ========================================================================
     UNIT 2: ALGORITHMS & PROBLEM SOLVING (20 Questions)
     ======================================================================== */
  "u2-c1": {
    behavior: { th: "ระดับการนำไปใช้ (Apply)", en: "Apply" },
    questions: [
      {
        q: {
          th: "1. โจทย์: คำนวณพื้นที่รูปสามเหลี่ยม (พื้นที่ = 0.5 × ฐาน × สูง) ข้อใดคือ Input?",
          en: "1. Problem: Calculate triangle area (Area = 0.5 × base × height). What is the Input?"
        },
        options: {
          th: [
            "ความยาวฐาน และ ความสูง",
            "ค่าพื้นที่รูปสามเหลี่ยม",
            "สูตร 0.5 × ฐาน × สูง",
            "หน่วยตารางเซนติเมตร"
          ],
          en: [
            "Base length and height",
            "Calculated triangle area",
            "The formula 0.5 × base × height",
            "Square centimeters unit"
          ]
        },
        answer: 0,
        explain: {
          th: "ความยาวฐานและความสูงคือข้อมูลที่ผู้ใช้ต้องป้อนเข้าสู่ระบบ (Input) เพื่อนำไปคำนวณ",
          en: "Base and height are the raw values supplied to the system (Input)."
        }
      },
      {
        q: {
          th: "2. จากโจทย์คำนวณพื้นที่รูปสามเหลี่ยม ขั้นตอน 'Area = 0.5 × base × height' จัดอยู่ในส่วนใดของโมเดล IPO?",
          en: "2. In the triangle area problem, 'Area = 0.5 × base × height' belongs to which part of IPO?"
        },
        options: {
          th: ["Input", "Process", "Output", "Feedback"],
          en: ["Input", "Process", "Output", "Feedback"]
        },
        answer: 1,
        explain: {
          th: "การคำนวณตามสูตรคือขั้นตอนการประมวลผล (Process)",
          en: "Computing the formula is the Process stage."
        }
      },
      {
        q: {
          th: "3. ในระบบคำนวณค่าไฟฟ้าประจำเดือน (รับจำนวนหน่วยที่ใช้ แล้วคูณอัตราค่าไฟต่อหน่วย) ข้อใดคือ Output?",
          en: "3. In a monthly electricity bill calculator (takes units used and multiplies by rate), what is the Output?"
        },
        options: {
          th: [
            "จำนวนหน่วยไฟฟ้าที่ใช้",
            "อัตราค่าไฟต่อหน่วย",
            "ยอดเงินค่าไฟฟ้าที่ต้องชำระ",
            "หมายเลขมิเตอร์ไฟฟ้า"
          ],
          en: [
            "Electricity units consumed",
            "Rate per unit",
            "Total electricity bill amount to pay",
            "Electric meter serial number"
          ]
        },
        answer: 2,
        explain: {
          th: "ยอดเงินค่าไฟฟ้าที่คำนวณเสร็จแล้วและแสดงให้ผู้ใช้ทราบคือ Output",
          en: "The computed total bill displayed to the user is the Output."
        }
      },
      {
        q: {
          th: "4. ลำดับที่ถูกต้องของกระบวนการแก้ปัญหา 4 ขั้นตอนคือข้อใด?",
          en: "4. What is the correct order of the 4-step problem-solving process?"
        },
        options: {
          th: [
            "วิเคราะห์ปัญหา → วางแผน → ดำเนินการ → ตรวจสอบและประเมินผล",
            "ดำเนินการ → วางแผน → วิเคราะห์ปัญหา → ตรวจสอบผล",
            "ตรวจสอบผล → วิเคราะห์ปัญหา → ดำเนินการ → วางแผน",
            "วางแผน → ตรวจสอบผล → วิเคราะห์ปัญหา → ดำเนินการ"
          ],
          en: [
            "Analyze problem → Plan → Implement → Test & Evaluate",
            "Implement → Plan → Analyze → Test",
            "Test → Analyze → Implement → Plan",
            "Plan → Test → Analyze → Implement"
          ]
        },
        answer: 0,
        explain: {
          th: "ต้องเริ่มจากวิเคราะห์ปัญหา วางแผน ลงมือดำเนินการ และปิดท้ายด้วยตรวจสอบและประเมินผลเสมอ",
          en: "Always follow: Analyze → Plan → Implement → Test & Evaluate."
        }
      },
      {
        q: {
          th: "5. ในเครื่องคิดเงินร้านค้า หากเครื่องสแกนบาร์โค้ดอ่านราคาสินค้าทุกชิ้นแล้วรวมเป็นยอดสุทธิ 'การบวกราคาสินค้าทุกชิ้นเข้าด้วยกัน' คือส่วนใด?",
          en: "5. At a store checkout, scanning item prices and summing them into a total—what is 'summing all item prices'?"
        },
        options: {
          th: ["Input", "Process", "Output", "Terminator"],
          en: ["Input", "Process", "Output", "Terminator"]
        },
        answer: 1,
        explain: {
          th: "การนำข้อมูลเข้า (ราคาสินค้าแต่ละชิ้น) มาบวกรวมกันคือการประมวลผล (Process)",
          en: "Adding the input prices together is the Process stage."
        }
      }
    ]
  },

  "u2-c2": {
    behavior: { th: "ระดับการนำไปใช้และวิเคราะห์ (Apply & Analyze)", en: "Apply & Analyze" },
    questions: [
      {
        q: {
          th: "1. จากรหัสลำลองบนเว็บไซต์: IF score >= 50 THEN OUTPUT 'PASS' ELSE OUTPUT 'FAIL' หากนักเรียนได้คะแนน 50 พอดี ผลลัพธ์จะเป็นอย่างไร?",
          en: "1. Given: IF score >= 50 THEN OUTPUT 'PASS' ELSE OUTPUT 'FAIL'. If score is exactly 50, what is the output?"
        },
        options: {
          th: ["PASS", "FAIL", "ไม่แสดงผลลัพธ์ใดๆ", "แสดงทั้ง PASS และ FAIL"],
          en: ["PASS", "FAIL", "No output", "Both PASS and FAIL"]
        },
        answer: 0,
        explain: {
          th: "เครื่องหมาย >= หมายถึง 'มากกว่าหรือเท่ากับ' ดังนั้น 50 >= 50 เป็นจริง (True) จึงแสดง PASS",
          en: ">= means 'greater than or equal to'. 50 >= 50 is True, so it outputs PASS."
        }
      },
      {
        q: {
          th: "2. หากเปลี่ยนเงื่อนไขเป็น IF score > 50 (ไม่มีเครื่องหมายเท่ากับ) แล้วป้อน score = 50 ผลลัพธ์จะเป็นอย่างไร?",
          en: "2. If the condition is changed to IF score > 50 (strictly greater) and score = 50, what is the output?"
        },
        options: {
          th: ["PASS", "FAIL", "Error", "50"],
          en: ["PASS", "FAIL", "Error", "50"]
        },
        answer: 1,
        explain: {
          th: "50 > 50 เป็นเท็จ (False) โปรแกรมจึงทำงานในฝั่ง ELSE และแสดง FAIL (นี่คือเหตุผลที่ต้องทดสอบกรณีขอบเขต!)",
          en: "50 > 50 is False, so execution enters the ELSE branch and outputs FAIL."
        }
      },
      {
        q: {
          th: "3. ข้อใดคือประโยชน์สำคัญของการเขียนรหัสลำลอง (Pseudocode) ก่อนลงมือเขียนโค้ดจริง?",
          en: "3. What is the main benefit of writing Pseudocode before actual coding?"
        },
        options: {
          th: [
            "ช่วยให้โฟกัสที่ตรรกะและลำดับขั้นตอนได้ง่าย โดยยังไม่ติดข้อจำกัดไวยากรณ์ของภาษาโปรแกรม",
            "สามารถนำไปรันบนคอมพิวเตอร์ได้ทันทีโดยไม่ต้องแปลงเป็นโปรแกรม",
            "ใช้แทนการทดสอบระบบได้ทั้งหมด",
            "ช่วยลดความจุไฟล์รูปภาพในเว็บไซต์"
          ],
          en: [
            "Focuses on logic and flow without worrying about strict programming syntax",
            "Can be executed directly by a CPU without coding",
            "Replaces software testing completely",
            "Compresses website image sizes"
          ]
        },
        answer: 0,
        explain: {
          th: "รหัสลำลองช่วยให้สื่อสารและตรวจสอบตรรกะอัลกอริทึมได้ชัดเจนก่อนแปลงเป็นภาษาโปรแกรมใดๆ",
          en: "Pseudocode lets you design and verify logic clearly before translating into any programming language."
        }
      },
      {
        q: {
          th: "4. ต้องการเขียนรหัสลำลองตรวจสอบเลขคู่หรือเลขคี่ เงื่อนไขใดถูกต้อง (โดย mod คือการหารเอาเศษ)?",
          en: "4. Which condition correctly checks if an integer N is even (where mod is remainder)?"
        },
        options: {
          th: [
            "IF N mod 2 == 0 THEN OUTPUT 'Even'",
            "IF N mod 2 == 1 THEN OUTPUT 'Even'",
            "IF N / 2 == 0 THEN OUTPUT 'Even'",
            "IF N + 2 == 0 THEN OUTPUT 'Even'"
          ],
          en: [
            "IF N mod 2 == 0 THEN OUTPUT 'Even'",
            "IF N mod 2 == 1 THEN OUTPUT 'Even'",
            "IF N / 2 == 0 THEN OUTPUT 'Even'",
            "IF N + 2 == 0 THEN OUTPUT 'Even'"
          ]
        },
        answer: 0,
        explain: {
          th: "จำนวนคู่คือจำนวนที่หารด้วย 2 ลงตัว (เศษเป็น 0) จึงตรวจสอบด้วย N mod 2 == 0",
          en: "An even number is divisible by 2 with remainder 0, checked via N mod 2 == 0."
        }
      },
      {
        q: {
          th: "5. ในโครงสร้าง IF-ELSE ของรหัสลำลอง คำสั่งใดทำหน้าที่ปิดขอบเขตของเงื่อนไขเพื่อไม่ให้สับสน?",
          en: "5. In structured Pseudocode, which keyword clearly closes an IF-ELSE block?"
        },
        options: {
          th: ["END IF", "INPUT", "START", "PRINT"],
          en: ["END IF", "INPUT", "START", "PRINT"]
        },
        answer: 0,
        explain: {
          th: "END IF ใช้ระบุจุดสิ้นสุดของบล็อกเงื่อนไข IF-ELSE ให้โครงสร้างอ่านง่ายและไม่กำกวม",
          en: "END IF marks the clear boundary where the IF-ELSE conditional block ends."
        }
      }
    ]
  },

  "u2-c3": {
    behavior: { th: "ระดับความเข้าใจและการนำไปใช้ (Understand & Apply)", en: "Understand & Apply" },
    questions: [
      {
        q: {
          th: "1. สัญลักษณ์รูปสี่เหลี่ยมด้านขนาน (Parallelogram) ในผังงานมาตรฐาน ANSI ใช้แทนการทำงานใด?",
          en: "1. What does a Parallelogram symbol represent in an ANSI Flowchart?"
        },
        options: {
          th: [
            "การรับข้อมูลเข้า หรือ การแสดงผลลัพธ์ (Input / Output)",
            "จุดเริ่มต้นและสิ้นสุด (Terminator)",
            "การคำนวณ (Process)",
            "การตรวจสอบเงื่อนไข (Decision)"
          ],
          en: [
            "Input or Output",
            "Start / End (Terminator)",
            "Process / Calculation",
            "Decision"
          ]
        },
        answer: 0,
        explain: {
          th: "สี่เหลี่ยมด้านขนานใช้สำหรับการรับข้อมูลเข้า (Input) และการแสดงผลออก (Output)",
          en: "The Parallelogram represents Input and Output operations."
        }
      },
      {
        q: {
          th: "2. หากต้องการเขียนขั้นตอน 'total = price * qty' ในผังงาน ต้องเลือกใช้สัญลักษณ์ใด?",
          en: "2. Which flowchart symbol should be used for 'total = price * qty'?"
        },
        options: {
          th: [
            "สี่เหลี่ยมผืนผ้า (Process)",
            "สี่เหลี่ยมข้าวหลามตัด (Decision)",
            "รูปแคปซูล/วงรี (Terminator)",
            "สี่เหลี่ยมด้านขนาน (Input/Output)"
          ],
          en: [
            "Rectangle (Process)",
            "Diamond (Decision)",
            "Oval / Capsule (Terminator)",
            "Parallelogram (Input/Output)"
          ]
        },
        answer: 0,
        explain: {
          th: "การคำนวณและกำหนดค่าให้ตัวแปรใช้สัญลักษณ์สี่เหลี่ยมผืนผ้า (Process)",
          en: "Calculations and assignments use the Rectangle (Process) symbol."
        }
      },
      {
        q: {
          th: "3. สัญลักษณ์การตัดสินใจ (Decision / สี่เหลี่ยมข้าวหลามตัด) ควรมีลูกศรออกจากกล่องอย่างน้อยกี่ทิศทาง?",
          en: "3. A Decision (Diamond) symbol must branch into how many labeled outcome paths?"
        },
        options: {
          th: [
            "2 ทิศทาง (จริง / เท็จ)",
            "1 ทิศทางเท่านั้น",
            "0 ทิศทาง (สิ้นสุดทันที)",
            "ต้องมี 5 ทิศทางเสมอ"
          ],
          en: [
            "2 paths (True / False)",
            "Only 1 path",
            "0 paths (terminates immediately)",
            "Always 5 paths"
          ]
        },
        answer: 0,
        explain: {
          th: "การตรวจสอบเงื่อนไขต้องมีทางเลือกอย่างน้อย 2 ทางคือ จริง (True/Yes) และ เท็จ (False/No)",
          en: "A conditional decision evaluates to True (Yes) or False (No), creating two branches."
        }
      },
      {
        q: {
          th: "4. ข้อใดคือหลักการเขียนผังงาน (Flowchart) ที่ถูกต้อง?",
          en: "4. Which is a valid best practice for drawing Flowcharts?"
        },
        options: {
          th: [
            "ต้องมีจุดเริ่มต้น (START) และจุดสิ้นสุด (END) และมีลูกศรแสดงทิศทางการไหลชัดเจน",
            "ไม่ต้องใส่ลูกศรเพื่อให้ผู้อ่านเดาทิศทางเอง",
            "สามารถใช้สัญลักษณ์วงรีแทนการคำนวณได้",
            "เส้นเชื่อมโยงสามารถปล่อยปลายลอยไว้โดยไม่เชื่อมกับกล่องใดก็ได้"
          ],
          en: [
            "Must have clear START and END terminators with directional flow arrows",
            "Omit arrows so readers can guess the direction",
            "Use ovals for arithmetic calculations",
            "Leave flow lines unconnected"
          ]
        },
        answer: 0,
        explain: {
          th: "ผังงานที่ดีต้องมีจุดเริ่มและจุดจบชัดเจน พร้อมลูกศรระบุลำดับการทำงานที่ต่อเนื่องไม่ขาดตอน",
          en: "Proper flowcharts always include START/END terminators and clear, connected directional arrows."
        }
      },
      {
        q: {
          th: "5. ในผังงานตรวจสอบผลสอบ (score >= 50) สัญลักษณ์ที่ใช้แสดงคำว่า 'PASS' และ 'FAIL' คือรูปทรงใด?",
          en: "5. In the exam pass flowchart (score >= 50), which shape displays 'PASS' and 'FAIL'?"
        },
        options: {
          th: [
            "สี่เหลี่ยมด้านขนาน (Input / Output)",
            "สี่เหลี่ยมข้าวหลามตัด (Decision)",
            "รูปแคปซูล (Terminator)",
            "วงกลมขนาดเล็ก"
          ],
          en: [
            "Parallelogram (Input / Output)",
            "Diamond (Decision)",
            "Capsule (Terminator)",
            "Small circle"
          ]
        },
        answer: 0,
        explain: {
          th: "การแสดงผลลัพธ์ PASS หรือ FAIL เป็นการแสดงผลออก (Output) จึงใช้รูปสี่เหลี่ยมด้านขนาน",
          en: "Displaying PASS or FAIL is an Output operation, so it uses a Parallelogram."
        }
      }
    ]
  },

  "u2-c4": {
    behavior: { th: "ระดับการวิเคราะห์และเปรียบเทียบ (Analyze)", en: "Analyze" },
    questions: [
      {
        q: {
          th: "1. มีรายชื่อนักเรียน 1,000 คนที่ 'ยังไม่ได้เรียงลำดับ' หากต้องการค้นหาชื่อคนหนึ่งทันทีโดยไม่เรียงก่อน ควรใช้วิธีใด?",
          en: "1. Given 1,000 UNSORTED student names, which search algorithm can be used immediately without sorting first?"
        },
        options: {
          th: [
            "Linear Search (การค้นหาแบบเชิงเส้น)",
            "Binary Search (การค้นหาแบบทวิภาค)",
            "ใช้ Binary Search ได้เลยโดยไม่ต้องเรียง",
            "ไม่สามารถค้นหาได้เลย"
          ],
          en: [
            "Linear Search",
            "Binary Search",
            "Binary Search works on unsorted lists",
            "It cannot be searched"
          ]
        },
        answer: 0,
        explain: {
          th: "Linear Search ตรวจทีละรายการตั้งแต่ต้นจนจบ จึงใช้ได้กับข้อมูลที่ยังไม่เรียงลำดับ ส่วน Binary Search ต้องเรียงข้อมูลก่อนเท่านั้น",
          en: "Linear Search works on unsorted data; Binary Search strictly requires sorted data."
        }
      },
      {
        q: {
          th: "2. กำหนดข้อมูลที่เรียงแล้ว: [10, 20, 30, 40, 50, 60, 70] หากใช้ Binary Search หาเลข 60 ค่าแรกที่ถูกนำมาเปรียบเทียบคือเลขใด?",
          en: "2. Given sorted list [10, 20, 30, 40, 50, 60, 70], what is the FIRST element checked by Binary Search when looking for 60?"
        },
        options: {
          th: ["10", "40", "60", "70"],
          en: ["10", "40", "60", "70"]
        },
        answer: 1,
        explain: {
          th: "Binary Search เริ่มเปรียบเทียบกับตำแหน่งตรงกลางก่อนเสมอ ค่าตรงกลางของ 7 ตัวคือ 40 (จากนั้นจึงตัดฝั่งซ้ายทิ้งและไปหาทางขวา)",
          en: "Binary Search always checks the midpoint first. The middle of 7 elements is 40."
        }
      },
      {
        q: {
          th: "3. ใน Selection Sort จากชุดข้อมูล [29, 10, 14, 37] รอบแรกจะสลับเลขคู่ใดเพื่อนำค่าน้อยที่สุดมาไว้ตำแหน่งแรก?",
          en: "3. In Selection Sort on [29, 10, 14, 37], which two numbers are swapped in the first pass to place the minimum first?"
        },
        options: {
          th: ["29 กับ 10", "14 กับ 37", "10 กับ 14", "29 กับ 37"],
          en: ["29 and 10", "14 and 37", "10 and 14", "29 and 37"]
        },
        answer: 0,
        explain: {
          th: "Selection Sort หาค่าน้อยสุดทั้งหมดคือ 10 แล้วสลับกับตัวแรก (29) ได้เป็น [10, 29, 14, 37]",
          en: "Selection Sort finds the minimum (10) and swaps it with the first element (29) → [10, 29, 14, 37]."
        }
      },
      {
        q: {
          th: "4. ข้อใดอธิบายหลักการทำงานของ Insertion Sort ได้ถูกต้องที่สุด?",
          en: "4. Which best describes how Insertion Sort works?"
        },
        options: {
          th: [
            "หยิบข้อมูลทีละตัวจากฝั่งที่ยังไม่เรียง แล้วนำไปแทรกในตำแหน่งที่ถูกต้องของฝั่งที่เรียงแล้ว",
            "สุ่มสลับตำแหน่งข้อมูลไปเรื่อยๆ จนกว่าจะเรียง",
            "แบ่งข้อมูลออกเป็นครึ่งหนึ่งแล้วตัดทิ้งทุกครั้ง",
            "ค้นหาค่ามากที่สุดแล้วลบออกจากรายการ"
          ],
          en: [
            "Takes one unsorted element at a time and inserts it into its proper position in the sorted portion",
            "Randomly swaps items until sorted",
            "Halves the list and discards half each time",
            "Finds the maximum and deletes it"
          ]
        },
        answer: 0,
        explain: {
          th: "Insertion Sort ทำงานเหมือนการจัดเรียงไพ่ในมือ โดยหยิบทีละใบไปแทรกในตำแหน่งที่เหมาะสม",
          en: "Insertion Sort builds the sorted section one element at a time, like sorting cards in hand."
        }
      },
      {
        q: {
          th: "5. เหตุใดระบบฐานข้อมูลขนาดใหญ่จึงนิยมจัดเรียงข้อมูล (Sorting) ไว้ล่วงหน้า?",
          en: "5. Why do large databases commonly keep key columns sorted?"
        },
        options: {
          th: [
            "เพื่อให้สามารถใช้การค้นหาแบบเร็ว เช่น Binary Search ได้อย่างมีประสิทธิภาพ",
            "เพื่อให้ใช้เวลาค้นหานานขึ้น",
            "เพื่อทำให้ไฟล์ข้อมูลหายไปบางส่วน",
            "เพราะคอมพิวเตอร์ไม่สามารถเก็บข้อมูลที่ยังไม่เรียงได้"
          ],
          en: [
            "So fast searching algorithms like Binary Search can locate records efficiently",
            "To make searching take longer",
            "To delete random records",
            "Because computers cannot store unsorted data"
          ]
        },
        answer: 0,
        explain: {
          th: "เมื่อข้อมูลเรียงลำดับแล้ว จะสามารถใช้ Binary Search ค้นหาได้อย่างรวดเร็วแทนการไล่ตรวจทีละตัว",
          en: "Sorted data enables Binary Search, dramatically reducing the number of comparisons needed."
        }
      }
    ]
  },

  /* ========================================================================
     UNIT 3: PROJECT DEVELOPMENT (20 Questions)
     ======================================================================== */
  "u3-c1": {
    behavior: { th: "ระดับการประเมินค่าและนำไปใช้ (Evaluate & Apply)", en: "Evaluate & Apply" },
    questions: [
      {
        q: {
          th: "1. ข้อใดเป็นการเขียน 'วัตถุประสงค์โครงงาน' ที่ชัดเจนและวัดผลได้มากที่สุด?",
          en: "1. Which is the clearest and most measurable Project Objective?"
        },
        options: {
          th: [
            "เพื่อพัฒนาเว็บแอปคำนวณปริมาณน้ำดื่มประจำวันที่มีความถูกต้อง 100% และมีผลประเมินความพึงพอใจเฉลี่ยไม่ต่ำกว่า 4.00",
            "เพื่อทำโครงงานให้เสร็จทันส่งก่อนสอบปลายภาค",
            "เพื่อให้ทุกคนในโลกมีสุขภาพดีตลอดไป",
            "เพื่อทดลองใช้คอมพิวเตอร์ในห้องเรียน"
          ],
          en: [
            "To build a daily hydration calculator web app with 100% calculation accuracy and ≥ 4.00 user satisfaction",
            "To finish the project before final exams",
            "To make everyone in the world healthy forever",
            "To try using classroom computers"
          ]
        },
        answer: 0,
        explain: {
          th: "วัตถุประสงค์ที่ดีต้องเฉพาะเจาะจงและมีตัวชี้วัดความสำเร็จที่ตรวจสอบได้จริง (เช่น ความถูกต้องและคะแนนประเมิน)",
          en: "A strong objective is specific and verifiable with clear success criteria."
        }
      },
      {
        q: {
          th: "2. การ 'ศึกษาความเป็นไปได้ (Feasibility Study)' ในขั้นตอนแรกของโครงงานควรพิจารณาเรื่องใดบ้าง?",
          en: "2. What factors should be assessed during a Project Feasibility Study?"
        },
        options: {
          th: [
            "ระยะเวลา งบประมาณ วัสดุอุปกรณ์ และทักษะของสมาชิกในทีม",
            "สีของปกเล่มรายงานและแบบอักษรเท่านั้น",
            "จำนวนเพื่อนที่อยู่ต่างโรงเรียน",
            "คะแนนสอบวิชาพลศึกษา"
          ],
          en: [
            "Timeline, budget, available tools/materials, and team skills",
            "Report cover color and font style only",
            "Number of friends at other schools",
            "Physical education grades"
          ]
        },
        answer: 0,
        explain: {
          th: "การประเมินเวลา งบประมาณ เครื่องมือ และทักษะทีมช่วยป้องกันไม่ให้ทำโครงงานเกินกำลังจนไม่เสร็จตามกำหนด",
          en: "Checking time, budget, resources, and team skills ensures the project is realistically achievable."
        }
      },
      {
        q: {
          th: "3. เหตุใดจึงต้องกำหนด 'ขอบเขตของโครงงาน (Project Scope)' ให้ชัดเจนตั้งแต่ต้น?",
          en: "3. Why is defining a clear Project Scope essential from the start?"
        },
        options: {
          th: [
            "เพื่อระบุชัดว่าระบบทำอะไรได้บ้างและกลุ่มเป้าหมายคือใคร ป้องกันงานบานปลาย",
            "เพื่อให้สามารถเพิ่มฟีเจอร์ไม่จำกัดได้ตลอดเวลา",
            "เพื่อไม่ต้องทำขั้นตอนการทดสอบ",
            "เพื่อตัดบทที่ 1 ออกจากรายงาน"
          ],
          en: [
            "To define exact features and target users, preventing scope creep",
            "To allow adding unlimited unplanned features",
            "To skip the testing stage",
            "To omit Chapter 1 from the report"
          ]
        },
        answer: 0,
        explain: {
          th: "ขอบเขตที่ชัดเจนช่วยให้ทีมควบคุมเวลาและประเมินความสำเร็จได้ตรงตามเป้าหมายที่ตกลงไว้",
          en: "Clear scope keeps the team focused, on schedule, and aligned on evaluation criteria."
        }
      },
      {
        q: {
          th: "4. ข้อใดเป็น 'ปัญหาโครงงาน' ที่เหมาะสำหรับนักเรียน ม.4 มากที่สุด?",
          en: "4. Which project problem is most realistic and suitable for a Grade 10 (M.4) team?"
        },
        options: {
          th: [
            "นักเรียนมักลืมรดน้ำแปลงผักเกษตรของโรงเรียนในวันหยุดเสาร์-อาทิตย์",
            "การสร้างยานอวกาศเพื่อเดินทางไปดาวอังคารภายใน 1 สัปดาห์",
            "การแก้ปัญหาภาวะเศรษฐกิจโลกทั้งระบบ",
            "การผลิตชิปซีพียูระดับ 2 นาโนเมตรด้วยตนเอง"
          ],
          en: [
            "Students forget to water the school vegetable garden on weekends",
            "Building a Mars spacecraft in one week",
            "Solving the entire global economy",
            "Manufacturing a 2nm CPU chip from scratch"
          ]
        },
        answer: 0,
        explain: {
          th: "เป็นปัญหาจริงใกล้ตัวในโรงเรียน สามารถแก้ได้ด้วยแนวคิดเชิงคำนวณและไมโครคอนโทรลเลอร์ภายในงบและเวลาที่เหมาะสม",
          en: "It is a concrete, local school problem solvable with computational thinking and microcontrollers within M.4 resources."
        }
      },
      {
        q: {
          th: "5. หากสมาชิกในทีมตั้งขอบเขตว่า 'รองรับการใช้งานเฉพาะนักเรียนระดับชั้น ม.4 จำนวน 1 ห้องเรียน' ข้อความนี้ควรอยู่ในหัวข้อใด?",
          en: "5. 'Targeted at one Grade 10 classroom' belongs under which section of the project proposal?"
        },
        options: {
          th: ["ขอบเขตของโครงงาน (Scope)", "ผลการทดสอบ (Results)", "บรรณานุกรม (References)", "ภาคผนวก (Appendix)"],
          en: ["Project Scope", "Results", "References", "Appendix"]
        },
        answer: 0,
        explain: {
          th: "การระบุกลุ่มเป้าหมายและกรอบการดำเนินงานจัดอยู่ในหัวข้อขอบเขตของโครงงาน",
          en: "Specifying target users and boundaries belongs in the Project Scope section."
        }
      }
    ]
  },

  "u3-c2": {
    behavior: { th: "ระดับการวิเคราะห์และนำไปใช้ (Analyze & Apply)", en: "Analyze & Apply" },
    questions: [
      {
        q: {
          th: "1. โครงงาน 'ระบบแจ้งเตือนความชื้นในดินและรดน้ำแปลงผักอัตโนมัติ' บูรณาการวิทยาการคำนวณกับกลุ่มสาระใดชัดเจนที่สุด?",
          en: "1. An 'Automated Soil Moisture & Plant Watering System' integrates Computing Science most directly with:"
        },
        options: {
          th: ["วิทยาศาสตร์ / การงานอาชีพ (เกษตร)", "ดนตรีสากล", "ประวัติศาสตร์โบราณ", "ภาษาต่างประเทศที่ 3"],
          en: ["Science / Agriculture", "Classical Music", "Ancient History", "Third Foreign Language"]
        },
        answer: 0,
        explain: {
          th: "ผสานความรู้เรื่องความชื้นในดินและการเจริญเติบโตของพืช (วิทยาศาสตร์/เกษตร) เข้ากับอัลกอริทึมและไมโครคอนโทรลเลอร์",
          en: "It combines plant science/agriculture (soil moisture needs) with microcontroller algorithms."
        }
      },
      {
        q: {
          th: "2. โครงงาน 'เว็บแอปวางแผนออมเงินและคำนวณดอกเบี้ยทบต้น' ใช้ความรู้จากวิชาใดร่วมกับวิทยาการคำนวณ?",
          en: "2. A 'Savings & Compound Interest Planner Web App' integrates Computing Science with:"
        },
        options: {
          th: ["คณิตศาสตร์ และ เศรษฐศาสตร์", "ทัศนศิลป์เท่านั้น", "พลศึกษาเท่านั้น", "นาฏศิลป์ไทย"],
          en: ["Mathematics and Economics", "Visual Arts only", "Physical Education only", "Traditional Dance"]
        },
        answer: 0,
        explain: {
          th: "ใช้สูตรดอกเบี้ยทบต้น (คณิตศาสตร์) และหลักการวางแผนการเงินส่วนบุคคล (เศรษฐศาสตร์)",
          en: "It applies compound interest formulas (Math) and personal finance concepts (Economics)."
        }
      },
      {
        q: {
          th: "3. ในโครงงาน 'ระบบเก็บสถิติและคัดแยกขยะพลาสติกในโรงเรียน' การวิเคราะห์ว่าวันใดมีขยะมากที่สุดคือการใช้แนวคิดเชิงคำนวณข้อใด?",
          en: "3. In a 'School Plastic Waste Tracker', analyzing which days have peak waste uses which pillar?"
        },
        options: {
          th: ["Pattern Recognition (การพิจารณารูปแบบ)", "Terminator", "Binary Search", "Selection Sort"],
          en: ["Pattern Recognition", "Terminator", "Binary Search", "Selection Sort"]
        },
        answer: 0,
        explain: {
          th: "การวิเคราะห์แนวโน้มปริมาณขยะที่เกิดขึ้นซ้ำๆ ในแต่ละวันของสัปดาห์คือ Pattern Recognition",
          en: "Identifying recurring weekly peaks in waste volume is Pattern Recognition."
        }
      },
      {
        q: {
          th: "4. ข้อใดสะท้อนตัวชี้วัด 'ว 4.2 ม.4/1' ได้ครบถ้วนที่สุด?",
          en: "4. Which project best fulfills all aspects of Standard SC 4.2 M.4/1?"
        },
        options: {
          th: [
            "ใช้แนวคิดเชิงคำนวณออกแบบระบบคัดกรองความเสี่ยงโรคอ้วน (บูรณาการสุขศึกษา) เพื่อช่วยให้นักเรียนดูแลสุขภาพได้จริง",
            "พิมพ์เอกสารประวัติส่วนตัวในโปรแกรม Word",
            "คัดลอกโค้ดจากอินเทอร์เน็ตมาส่งโดยไม่เข้าใจการทำงาน",
            "วาดภาพระบายสีลงกระดาษโดยไม่มีการวิเคราะห์ปัญหา"
          ],
          en: [
            "Using computational thinking to build a BMI/health tracker (integrated with Health Education) for real student wellness",
            "Typing a personal biography in Word",
            "Copying code online without understanding it",
            "Coloring a paper drawing without problem analysis"
          ]
        },
        answer: 0,
        explain: {
          th: "ครบทั้ง 3 องค์ประกอบของตัวชี้วัด ว 4.2 ม.4/1: แนวคิดเชิงคำนวณ + บูรณาการวิชาอื่น + เชื่อมโยงชีวิตจริงอย่างสร้างสรรค์",
          en: "It satisfies all 3 elements of SC 4.2 M.4/1: computational thinking, cross-subject integration, and real-life connection."
        }
      },
      {
        q: {
          th: "5. ในระบบรดน้ำอัตโนมัติ 'ค่าความชื้นในดินที่อ่านได้จากเซนเซอร์' จัดเป็นส่วนใดของโมเดล IPO?",
          en: "5. In an automated plant watering system, the 'soil moisture reading from the sensor' is which part of IPO?"
        },
        options: {
          th: ["Input (ข้อมูลเข้า)", "Output (ข้อมูลออก)", "Process (การประมวลผล)", "Report (รายงาน)"],
          en: ["Input", "Output", "Process", "Report"]
        },
        answer: 0,
        explain: {
          th: "ค่าจากเซนเซอร์เป็นข้อมูลเข้า (Input) เพื่อนำไปเปรียบเทียบเงื่อนไข (Process) และสั่งเปิด/ปิดปั๊มน้ำ (Output)",
          en: "Sensor readings are Input used by the algorithm (Process) to control the water pump (Output)."
        }
      }
    ]
  },

  "u3-c3": {
    behavior: { th: "ระดับการนำไปใช้ (Apply)", en: "Apply" },
    questions: [
      {
        q: {
          th: "1. เหตุใดทีมพัฒนาโครงงานจึงควรออกแบบอัลกอริทึมและผังงาน 'ก่อน' ลงมือเขียนโค้ดหรือประกอบวงจร?",
          en: "1. Why should a project team design algorithms and flowcharts BEFORE coding or wiring hardware?"
        },
        options: {
          th: [
            "เพื่อให้ทุกคนเห็นภาพการทำงานตรงกัน ลดข้อผิดพลาดและลดเวลาการรื้อแก้ภายหลัง",
            "เพื่อให้ใช้เวลาทำโครงงานนานขึ้น",
            "เพราะเขียนโค้ดโดยไม่มีผังงานคอมพิวเตอร์จะเปิดไม่ติด",
            "เพื่อให้ได้จำนวนหน้าเอกสารมากขึ้นเท่านั้น"
          ],
          en: [
            "So the team shares a clear blueprint, reducing bugs and costly rework later",
            "To make the project take longer",
            "Because computers cannot turn on without a flowchart",
            "Only to increase report page count"
          ]
        },
        answer: 0,
        explain: {
          th: "การออกแบบก่อนลงมือทำช่วยตรวจพบช่องโหว่ทางตรรกะตั้งแต่ต้น ประหยัดเวลาและงบประมาณ",
          en: "Designing first catches logic flaws early, saving both time and resources."
        }
      },
      {
        q: {
          th: "2. เครื่องมือใดเหมาะที่สุดสำหรับการวางแผนกำหนดเวลา (Timeline) และติดตามความคืบหน้าของทีม?",
          en: "2. Which tool is best for scheduling milestones (Timeline) and tracking team progress?"
        },
        options: {
          th: [
            "ตารางแผนการดำเนินงาน (Gantt Chart / Action Plan) ระบุงาน ผู้รับผิดชอบ และกำหนดเสร็จ",
            "การจำไว้ในใจโดยไม่จดบันทึก",
            "การรอทำทั้งหมดในคืนก่อนวันส่ง",
            "การเขียนเฉพาะรายชื่อสมาชิกโดยไม่แบ่งงาน"
          ],
          en: [
            "A Gantt Chart / Action Plan specifying tasks, owners, and deadlines",
            "Keeping everything in memory without writing it down",
            "Doing everything the night before submission",
            "Listing team names without assigning roles"
          ]
        },
        answer: 0,
        explain: {
          th: "ตารางแผนงานที่ระบุผู้รับผิดชอบและกำหนดเสร็จชัดเจนช่วยให้ทีมส่งงานทันเวลาและตรวจสอบคอขวดได้ง่าย",
          en: "An explicit Action Plan with owners and deadlines keeps the team accountable and on schedule."
        }
      },
      {
        q: {
          th: "3. การแบ่งหน้าที่ในทีมโครงงาน (เช่น คนออกแบบระบบ คนเขียนโค้ด คนทดสอบ คนจัดทำเอกสาร) สอดคล้องกับแนวคิดเชิงคำนวณข้อใด?",
          en: "3. Splitting team roles (designer, developer, tester, documenter) mirrors which Computational Thinking pillar?"
        },
        options: {
          th: ["Decomposition (การแบ่งปัญหาย่อย)", "Binary Search", "Selection Sort", "Abstraction"],
          en: ["Decomposition", "Binary Search", "Selection Sort", "Abstraction"]
        },
        answer: 0,
        explain: {
          th: "การแตกงานใหญ่ของโครงงานออกเป็นหน้าที่ย่อยที่ชัดเจนคือการประยุกต์ใช้ Decomposition ในการทำงานร่วมกัน",
          en: "Breaking project execution into distinct sub-roles applies Decomposition to teamwork."
        }
      },
      {
        q: {
          th: "4. ระหว่างขั้นตอน 'ดำเนินงานและพัฒนาโครงงาน' สิ่งใดที่ทีมควรทำควบคู่กันไปอย่างสม่ำเสมอ?",
          en: "4. During the 'Implementation & Development' stage, what should the team do consistently?"
        },
        options: {
          th: [
            "จดบันทึกความคืบหน้า ปัญหาที่พบ และวิธีแก้ไข (Logbook) เพื่อนำไปใช้อ้างอิงในรายงาน",
            "ลบไฟล์เวอร์ชันเก่าทิ้งทั้งหมดทุกวันโดยไม่สำรองข้อมูล",
            "ไม่สื่อสารกันจนกว่าจะถึงวันนำเสนอ",
            "เปลี่ยนหัวข้อโครงงานใหม่ทุกสัปดาห์"
          ],
          en: [
            "Keep a progress & issue logbook for reference in testing and the final report",
            "Delete all backups every day",
            "Avoid communicating until presentation day",
            "Change the project topic every week"
          ]
        },
        answer: 0,
        explain: {
          th: "การบันทึก Logbook ช่วยให้ติดตามการแก้ไขปัญหาและเขียนรายงานบทที่ 3–5 ได้อย่างถูกต้องแม่นยำ",
          en: "Maintaining a logbook ensures accurate documentation of methods, issues, and fixes in Chapters 3–5."
        }
      },
      {
        q: {
          th: "5. หากแผนงานเดิมเจอปัญหาอุปกรณ์ขาดตลาดกะทันหัน ทีมควรปฏิบัติอย่างไร?",
          en: "5. If a planned hardware part suddenly goes out of stock, what is the best response?"
        },
        options: {
          th: [
            "ประเมินอุปกรณ์ทดแทนหรือจำลองการทำงานด้วยโปรแกรม (เช่น Wokwi/Tinkercad) โดยคงวัตถุประสงค์หลักไว้",
            "ยกเลิกโครงงานและไม่ส่งงาน",
            "ปลอมแปลงผลการทดสอบโดยไม่ได้ทดลองจริง",
            "ปล่อยทิ้งไว้โดยไม่แจ้งครูที่ปรึกษา"
          ],
          en: [
            "Evaluate alternative parts or use a simulator (e.g., Wokwi/Tinkercad) while keeping core objectives",
            "Cancel the project and submit nothing",
            "Fabricate test results without testing",
            "Ignore the issue without informing the advisor"
          ]
        },
        answer: 0,
        explain: {
          th: "การปรับแผนโดยคงเป้าหมายหลักไว้และใช้เครื่องมือจำลองช่วยแก้ปัญหาได้จริงอย่างซื่อสัตย์ทางวิชาการ",
          en: "Adapting with alternative parts or simulators preserves core objectives and academic integrity."
        }
      }
    ]
  },

  "u3-c4": {
    behavior: { th: "ระดับการวิเคราะห์และประเมินค่า (Analyze & Evaluate)", en: "Analyze & Evaluate" },
    questions: [
      {
        q: {
          th: "1. การทดสอบ 'กรณีขอบเขต (Edge Cases)' เช่น ป้อนคะแนน 0, 50, 100 หรือป้อนค่าติดลบ มีประโยชน์อย่างไร?",
          en: "1. Why is testing 'Edge Cases' (e.g., entering 0, 50, 100, or negative values) important?"
        },
        options: {
          th: [
            "ช่วยค้นหาข้อผิดพลาดที่มักซ่อนอยู่ตรงเงื่อนไขรอยต่อหรือข้อมูลผิดปกติ",
            "ทำให้โปรแกรมทำงานช้าลง",
            "ใช้แทนการเขียนรายงานบทที่ 4",
            "ไม่มีความจำเป็นหากทดสอบเลขปกติผ่านแล้ว"
          ],
          en: [
            "Uncovers hidden bugs at boundary conditions or unexpected inputs",
            "Slows down the program",
            "Replaces Chapter 4 of the report",
            "Unnecessary if normal numbers worked"
          ]
        },
        answer: 0,
        explain: {
          th: "ข้อผิดพลาดในโปรแกรมมักเกิดที่จุดรอยต่อ (เช่น > กับ >=) หรือข้อมูลที่ไม่คาดคิด การทดสอบ Edge Cases จึงสำคัญมาก",
          en: "Bugs frequently hide at boundary conditions (like > vs >=) and unusual inputs."
        }
      },
      {
        q: {
          th: "2. ในรายงานโครงงาน 5 บท 'ที่มาและความสำคัญ วัตถุประสงค์ และขอบเขต' ควรอยู่ในบทใด?",
          en: "2. In a 5-chapter report, where do 'Background, Objectives, and Scope' belong?"
        },
        options: {
          th: ["บทที่ 1 บทนำ", "บทที่ 2 เอกสารที่เกี่ยวข้อง", "บทที่ 4 ผลการดำเนินงาน", "บทที่ 5 สรุปผล"],
          en: ["Chapter 1: Introduction", "Chapter 2: Related Literature", "Chapter 4: Results", "Chapter 5: Conclusion"]
        },
        answer: 0,
        explain: {
          th: "บทที่ 1 บทนำ เป็นส่วนอธิบายเหตุผลที่ทำโครงงาน วัตถุประสงค์ ขอบเขต และประโยชน์ที่คาดว่าจะได้รับ",
          en: "Chapter 1 (Introduction) covers rationale, objectives, scope, and expected benefits."
        }
      },
      {
        q: {
          th: "3. ตารางผลการทดสอบการทำงานของชิ้นงานและกราฟสรุปความพึงพอใจของผู้ใช้ ควรนำไปใส่ในรายงานบทใด?",
          en: "3. Test result tables and user satisfaction charts belong in which chapter?"
        },
        options: {
          th: ["บทที่ 1 บทนำ", "บทที่ 2 เอกสารที่เกี่ยวข้อง", "บทที่ 3 วิธีดำเนินงาน", "บทที่ 4 ผลการดำเนินงาน"],
          en: ["Chapter 1: Introduction", "Chapter 2: Related Literature", "Chapter 3: Methodology", "Chapter 4: Results"]
        },
        answer: 3,
        explain: {
          th: "บทที่ 4 ผลการดำเนินงาน ใช้สำหรับนำเสนอผลลัพธ์จริงที่ได้จากการพัฒนาและทดสอบระบบ",
          en: "Chapter 4 (Results) presents actual implementation outcomes, test tables, and evaluation charts."
        }
      },
      {
        q: {
          th: "4. 'ปัญหาอุปสรรคที่พบและแนวทางการพัฒนาต่อยอดในอนาคต' ควรเขียนไว้ในรายงานบทใด?",
          en: "4. Where should 'Limitations and Future Improvements' be written?"
        },
        options: {
          th: [
            "บทที่ 5 สรุปผล อภิปรายผล และข้อเสนอแนะ",
            "บทที่ 1 บทนำ",
            "บทที่ 2 เอกสารและงานวิจัยที่เกี่ยวข้อง",
            "สารบัญ"
          ],
          en: [
            "Chapter 5: Conclusion, Discussion & Recommendations",
            "Chapter 1: Introduction",
            "Chapter 2: Related Literature",
            "Table of Contents"
          ]
        },
        answer: 0,
        explain: {
          th: "บทที่ 5 สรุปผลตามวัตถุประสงค์ อภิปรายข้อจำกัด และให้ข้อเสนอแนะเพื่อพัฒนาต่อในอนาคต",
          en: "Chapter 5 summarizes findings against objectives, discusses limitations, and recommends future work."
        }
      },
      {
        q: {
          th: "5. ข้อใดคือองค์ประกอบของการนำเสนอโครงงานที่มีคุณภาพ?",
          en: "5. Which best describes a high-quality project presentation?"
        },
        options: {
          th: [
            "สื่อสารปัญหา วิธีแก้ และผลลัพธ์อย่างกระชับ พร้อมสาธิตชิ้นงานจริงและตอบคำถามได้อย่างมีเหตุผล",
            "อ่านตัวอักษรทุกบรรทัดจากสไลด์โดยไม่สบตาผู้ฟัง",
            "ใส่ข้อความเต็มสไลด์โดยไม่มีภาพหรือแผนภาพประกอบ",
            "ไม่ต้องเตรียมสาธิตการทำงานของชิ้นงาน"
          ],
          en: [
            "Clearly communicates problem, solution, and results with a live demo and confident Q&A",
            "Reads every line off dense slides without eye contact",
            "Fills slides with wall-of-text and no visuals",
            "Skips demonstrating the working solution"
          ]
        },
        answer: 0,
        explain: {
          th: "การนำเสนอที่ดีต้องชัดเจน กระชับ มีการสาธิตจริง และแสดงความเข้าใจในโครงงานผ่านการตอบคำถาม",
          en: "Great presentations are concise, visually clear, feature a live demo, and demonstrate mastery during Q&A."
        }
      }
    ]
  }
};
