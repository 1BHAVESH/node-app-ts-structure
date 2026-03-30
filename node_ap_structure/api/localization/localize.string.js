import en from './en.js';
import hi from './hi.js';


const languages = {
  en,
  hi,
};

class LocalizationService {
    static checkStrLocalization(key, language = 'en') {
        const selectedLang = languages[language] || languages['en'];
        return selectedLang[key]; 
    }

    static localize(key,language = 'en', dynamicFields = {}) {
        const selectedLang = languages[language] || languages['en'];
        const rawString = selectedLang[key];
        if(rawString){
        return rawString.replace(/{{(\w+)}}/g, (match, param) =>
            dynamicFields[param] !== undefined ? dynamicFields[param] : match
        );
        }else{
            return key;
        }
    }
}

export default LocalizationService;


// import stringConstant from '../common/stringConstants';

// function localize(key, lang) {
//    if (lang === "Hindi" && stringConstant?.German[key]) {
//       return stringConstant.Hindi[key];
//    } else {
//       return stringConstant?.English[key] || stringConstant?.Hindi[key] || "Unknown Translated Error";
//    }
// }








