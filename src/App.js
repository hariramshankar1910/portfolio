import React from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import About from './components/About';
import Skills from './components/Skills';
import CodeSnippet from './components/CodeSnippet';
import Projects from './components/Projects';
import Experience from './components/Experience';
import Credentials from './components/Credentials';
import Contact from './components/Contact';
import Footer from './components/Footer';
import './App.css';

import {
  profile,
  highlights,
  programmingLanguages,
  skillCategories,
  projects,
  experiences,
  certifications,
  education,
  additionalProfile,
  codeSnippets,
  contactInfo,
} from './data/portfolioData';

function App() {
  return (
    <div className="App">
      <Navbar />
      <Hero profile={profile} />
      <main className="portfolio-content">
        <About profile={profile} highlights={highlights} />
        <Skills
          programmingLanguages={programmingLanguages}
          skillCategories={skillCategories}
        />
        <CodeSnippet snippets={codeSnippets} />
        <Projects projects={projects} />
        <Experience experiences={experiences} />
        <Credentials
          certifications={certifications}
          education={education}
          additionalProfile={additionalProfile}
        />
        <Contact contact={contactInfo} />
      </main>
      <Footer />
    </div>
  );
}

export default App;
