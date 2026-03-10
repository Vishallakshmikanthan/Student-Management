from database import Database

db = Database()
dept_mapping =  {
 	"CE": "Civil Engineering",
	"CS": "Computer Science and Engineering",
	"EC": "Electronics and Communication Engineering",
	"EE": "Electrical and Electronics Engineering",
	"EI": "Electronics and Instrumentation Engineering",
	"IC": "Instrumentation and Control Engineering",
	"ME": "Mechanical Engineering",
	"PR": "Production Engineering",
	"IT": "Information Technology",
	"AI": "Artificial Intelligence and Data Science",
	"CB": "Computer Science and Business Systems",
	"MU": "Mechanical and Automation",
	"CJ": "Integrated CSE",
	"AM": "Artificial Intelligence and Machine Learning",
	"CL": "Computer Science And Engineering (Internet Of Things)",
    "SC": "Computer Science and Engineering (Cyber Security)"
    }
for dept_code, dept_name in dept_mapping.items():
    db.create_department(dept_name, dept_code)
db.create_organization("SEC")
db.create_organization("SIT")