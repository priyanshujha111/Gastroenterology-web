import { Route, Routes } from 'react-router-dom'
import Layout from './layout/Layout.jsx'
import Home from './pages/Home.jsx'
import About from './pages/About.jsx'
import Courses from './pages/Courses.jsx'
import CourseDetail from './pages/CourseDetail.jsx'
import Doctors from './pages/Doctors.jsx'
import DoctorProfile from './pages/DoctorProfile.jsx'
import Hospitals from './pages/Hospitals.jsx'
import PrivacyPolicy from './pages/PrivacyPolicy.jsx'
import Support from './pages/Support.jsx'
import Contact from './pages/Contact.jsx'
import Terms from './pages/Terms.jsx'
import RefundPolicy from './pages/RefundPolicy.jsx'
import Sitemap from './pages/Sitemap.jsx'
import NotFound from './pages/NotFound.jsx'
import { COURSE_TYPES } from './data/courseTypes.js'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        {/* /courses and /courses/{certificates,fellowships,pg-diplomas}. One shared <Courses />, so switching
            type keeps the page mounted. These fixed paths win over courses/:slug below. */}
        <Route element={<Courses />}>
          <Route path="courses" element={null} />
          {COURSE_TYPES.map(({ slug }) => (
            <Route key={slug} path={`courses/${slug}`} element={null} />
          ))}
        </Route>
        <Route path="courses/:slug" element={<CourseDetail />} />
        <Route path="doctors" element={<Doctors />} />
        <Route path="doctors/:id" element={<DoctorProfile />} />
        <Route path="hospitals" element={<Hospitals />} />
        <Route path="privacy-policy" element={<PrivacyPolicy />} />
        <Route path="contact" element={<Contact />} />
        <Route path="support" element={<Support />} />
        <Route path="terms" element={<Terms />} />
        <Route path="refund-policy" element={<RefundPolicy />} />
        <Route path="sitemap" element={<Sitemap />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}