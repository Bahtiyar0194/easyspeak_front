// Знаки препинания разных языков: латиница/кириллица, испанские ¿¡,
// кавычки «» „“, многоточие, китайские и японские 。、！？，
const PUNCTUATION_END = /[.,!?;:…»"”。、！？，]$/;
const PUNCTUATION_ALL = /[.,!?;:…«»„“”"¿¡。、！？，]/g;

export function endsWithPunctuation(str) {
    if(str && str.length){
        return PUNCTUATION_END.test(str);
    }
    else{
        return '';
    }
};

export function removePunctuation(str) {
    if(str && str.length){
        return str.replace(PUNCTUATION_ALL, '');
    }
    else{
        return '';
    }
};
