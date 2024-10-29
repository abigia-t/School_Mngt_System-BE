const EventEmitter = require("events").EventEmitter;

exports.healthcheck = async (req, res, next) => {

    return res.json({
        message: "Stat service active ✅"
    })
}

exports.getStats = async (req, res, next) => {

    const workflow = new EventEmitter();

    workflow.on("fetchStudents", async () => {
        
        const studentCount = await req.prismaRead.Student.count({
            // where: {
            // },
        });
        
        workflow.emit("fetchParents", {
            studentCount: studentCount
        });
    });
    
    workflow.on("fetchParents", async (stat) =>{

        const parentCount = await req.prismaRead.Parent.count({
            // where: {
            // },
        });

        workflow.emit("fetchTeachers", {
            ...stat,
            parentCount: parentCount
        });
    });

    workflow.on("fetchTeachers", async (stat) =>{

        const teacherCount = await req.prismaRead.Teacher.count({
            // where: {
            // },
        });

        workflow.emit("respond", {
            ...stat,
            teacherCount: teacherCount
        });
    })

    workflow.on("respond", (stat) => {
        res.json(stat);
    });
    
    workflow.emit("fetchStudents");
}