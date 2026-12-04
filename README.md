# Interactive DNA Explorer

An interactive 3D learning experience for exploring the structure, chemistry, and biology of DNA.

**Interactive DNA Explorer** is an educational application that makes the molecular structure of DNA easier to explore through a three-dimensional visualization and a collection of interactive learning modules.

It is designed for learners and educators in medicine, biology, biochemistry, biotechnology, molecular biology, and related life sciences.

## Overview

DNA is more than a double helix. Its structure involves molecular geometry, chemical bonding, strand polarity, base pairing, sugar conformation, and interactions that support replication and biological function.

Interactive DNA Explorer brings these concepts together in one interactive environment.

Users can rotate and inspect a 3D DNA model, explore molecular features, examine structural measurements, and test their understanding through an integrated assessment module.

## Features

### 1. Interactive 3D DNA Visualization
- Explore a three-dimensional B-DNA double helix.
- Inspect the two antiparallel DNA strands.
- Examine the sugar-phosphate backbone, nitrogenous bases, and hydrogen bonds.
- Explore molecular features using interactive controls.

### 2. Base Pair Explorer
- Explore Watson–Crick base pairing.
- Understand complementary A–T and G–C pairing.
- Examine hydrogen-bonding interactions.
- Investigate the structural features of individual base pairs.

### 3. Sugar & Backbone
- Explore the deoxyribose sugar structure.
- Examine sugar pucker and backbone geometry.
- Investigate phosphodiester linkages.
- Understand the chemical organization of the DNA backbone.

### 4. Polarity & Replication
- Understand 5′ and 3′ strand polarity.
- Explore antiparallel DNA organization.
- Learn about leading and lagging strand synthesis.
- Examine RNA primers and Okazaki fragments through an educational replication schematic.

### 5. Grooves & DNA Forms
- Explore the major and minor grooves of DNA.
- Understand how groove geometry contributes to molecular recognition.
- Compare the structural characteristics of A-DNA, B-DNA, and Z-DNA.

### 6. Quiz & Assessment
- Test knowledge through university-level multiple-choice questions.
- Explore questions across the major learning modules.
- Review explanations and missed questions.
- Track assessment progress and topic-level performance.

## Scientific Foundation

The visualization uses canonical B-DNA structural parameters as its educational reference.

| Parameter | Reference value |
|---|---:|
| Helical rise per base pair | 3.4 Å |
| Base pairs per turn | 10.5 |
| Helical twist per base pair | ~34.29° |
| Approximate outer diameter | ~20 Å |
| Glycosidic phase offset | ~140° |

The application also includes educational representations of:
- Watson–Crick hydrogen bonding.
- Deoxyribose sugar conformation.
- Phosphodiester backbone linkages.
- DNA strand polarity.
- Major and minor groove geometry.

**Scientific scope:** The application is an educational structural visualization based on idealized molecular geometry. It is not an experimental molecular structure, molecular-dynamics simulation, or substitute for primary structural biology data.

## Technology

The project uses modern web technologies to deliver an interactive browser-based experience.

- React
- TypeScript
- Three.js
- WebGL
- Vite
- CSS

## Running Locally

Clone the repository:

```bash
git clone <YOUR_REPOSITORY_URL>
cd <YOUR_PROJECT_DIRECTORY>
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Create a production build:

```bash
npm run build
```

The available test and verification commands may vary with the project configuration. Check `package.json` for the current scripts.

## Compatibility

The application is designed for modern desktop and mobile browsers.

The interface includes responsive layouts and interactive controls intended to support different screen sizes.

Performance may vary depending on the device's graphics hardware and WebGL support.

## Educational Purpose

Interactive DNA Explorer is intended to support:
- Undergraduate and postgraduate learning.
- Medical and life-sciences education.
- Molecular biology and biochemistry revision.
- Independent exploration of DNA structure.
- Teaching and classroom demonstrations.

It is an educational resource and should not be used for clinical diagnosis, treatment decisions, or experimental research without independent validation.

## Project Status

The project has undergone staged development, including structural visualization, educational modules, assessment improvements, responsive interface refinements, and accessibility testing.

Further refinements and release-readiness checks are ongoing.

## License

**License: To be determined.**

Unless a licence is explicitly added to this repository, all rights are reserved by the copyright holder. No permission to redistribute, modify, or commercially use the source code should be assumed.

## Acknowledgements

This project builds on established concepts in molecular biology, structural biochemistry, and DNA chemistry.

The scientific concepts presented are intended to make established molecular principles more accessible through interactive visualization.
