import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./components/Home";
import Login from "./components/Login";
import ExaminerDashboard from "./components/examiner/ExaminerDashboard";
import UploadQuestionPaper from "./components/examiner/UploadQuestionPaper";
import AdminDashboard from "./components/admin/AdminDashboard";
import AddExaminer from "./components/admin/AddExaminer";
import {About, HowItWorks, FeaturesPage,Contact, NotFound} from "./components/InfoPages";
import ScrollManager from "./components/common/ScrollManager";

function App() {
  return (
    <BrowserRouter>
      <ScrollManager />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />

        <Route path="/about" element={<About />} />
        <Route path="/how-it-works" element={<HowItWorks />} />
        <Route path="/features" element={<FeaturesPage />} />
        <Route path="/contact" element={<Contact />} />

        <Route path="/examiner/dashboard" element={<ExaminerDashboard />} />
        <Route path="/examiner/upload" element={<UploadQuestionPaper />} />
        
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/add-examiner" element={<AddExaminer />} />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
